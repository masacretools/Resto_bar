import { desc, eq, inArray } from 'drizzle-orm';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { mesas, pedidoDetalles, pedidos, productos } from '../db/schema.js';
import { auth } from '../middleware/auth.js';
import { obtenerPedidoResumen } from '../services/pedidos.js';
import { emitirPedidoActualizado, emitirPedidoCreado } from '../socket/index.js';

const router = Router();

function sesionDe(req: Request): string {
  return String(req.headers['x-sesion-mesa'] ?? '').trim();
}

function sesionValida(mesa: { bloqueada: boolean; sesionToken: string | null }, sesion: string): boolean {
  return !mesa.bloqueada || (Boolean(sesion) && sesion === mesa.sesionToken);
}

const crearPedidoSchema = z.object({
  items: z
    .array(
      z.object({
        productoId: z.number().int().positive(),
        cantidad: z.number().int().positive().max(50),
        notas: z.string().max(200).optional(),
      }),
    )
    .min(1),
});

/** El comensal envía su pedido desde el celular (público). */
router.post('/', async (req, res) => {
  const tokenMesa = String(req.body?.token ?? '').trim();
  const parsed = crearPedidoSchema.safeParse(req.body);

  if (!tokenMesa || !parsed.success) {
    res.status(400).json({ error: 'Falta la mesa o el pedido no es válido' });
    return;
  }

  const [mesa] = await db.select().from(mesas).where(eq(mesas.token, tokenMesa)).limit(1);
  if (!mesa || !mesa.activa) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }
  if (!sesionValida(mesa, sesionDe(req))) {
    res.status(409).json({ error: 'Mesa ocupada por otro comensal', ocupada: true });
    return;
  }

  const ids = parsed.data.items.map((i) => i.productoId);
  const prods = await db.select().from(productos).where(inArray(productos.id, ids));
  const porId = new Map(prods.map((p) => [p.id, p]));

  let total = 0;
  const lineas: Array<{
    productoId: number;
    cantidad: number;
    precioUnitario: string;
    notas?: string;
  }> = [];

  for (const item of parsed.data.items) {
    const producto = porId.get(item.productoId);
    if (!producto || !producto.disponible) {
      res.status(400).json({ error: `El producto ${item.productoId} no está disponible` });
      return;
    }
    total += Number(producto.precio) * item.cantidad;
    lineas.push({
      productoId: producto.id,
      cantidad: item.cantidad,
      precioUnitario: producto.precio,
      notas: item.notas,
    });
  }

  const [pedido] = await db
    .insert(pedidos)
    .values({ mesaId: mesa.id, total: total.toFixed(2) })
    .returning();

  await db.insert(pedidoDetalles).values(lineas.map((l) => ({ ...l, pedidoId: pedido.id })));

  const resumen = await obtenerPedidoResumen(pedido.id);
  if (resumen) emitirPedidoCreado(resumen);

  res.status(201).json(resumen);
});

/** Pedidos de una mesa (público, para que el comensal vea el estado). */
router.get('/mesa/:token', async (req, res) => {
  const [mesa] = await db.select().from(mesas).where(eq(mesas.token, req.params.token)).limit(1);
  if (!mesa) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }
  if (!sesionValida(mesa, sesionDe(req))) {
    res.status(409).json({ error: 'Mesa ocupada por otro comensal', ocupada: true });
    return;
  }

  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(eq(pedidos.mesaId, mesa.id))
    .orderBy(desc(pedidos.id))
    .limit(20);

  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  res.json(resumenes.filter(Boolean));
});

/** Cola de cobro en caja. */
router.get('/pendientes', auth(['cajero', 'admin']), async (_req, res) => {
  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(eq(pedidos.estado, 'pendiente_pago'))
    .orderBy(pedidos.id);

  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  res.json(resumenes.filter(Boolean));
});

/** Comandas activas en cocina (ya pagadas). */
router.get('/cocina', auth(['cocina', 'admin']), async (_req, res) => {
  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(
      inArray(pedidos.estado, ['pagado', 'recibido', 'en_preparacion', 'listo']),
    )
    .orderBy(pedidos.id);

  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  res.json(resumenes.filter(Boolean));
});

router.get('/:id', auth(), async (req, res) => {
  const resumen = await obtenerPedidoResumen(Number(req.params.id));
  if (!resumen) {
    res.status(404).json({ error: 'Pedido no encontrado' });
    return;
  }
  res.json(resumen);
});

const cambiarEstadoSchema = z.object({
  estado: z.enum(['recibido', 'en_preparacion', 'listo', 'entregado']),
});

router.patch('/:id/estado', auth(['cocina', 'admin']), async (req, res) => {
  const id = Number(req.params.id);
  const parsed = cambiarEstadoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Estado no válido' });
    return;
  }

  const [pedido] = await db
    .update(pedidos)
    .set({ estado: parsed.data.estado })
    .where(eq(pedidos.id, id))
    .returning();

  if (!pedido) {
    res.status(404).json({ error: 'Pedido no encontrado' });
    return;
  }

  // Al entregar el pedido se libera la mesa para el siguiente comensal.
  if (parsed.data.estado === 'entregado') {
    await db
      .update(mesas)
      .set({ bloqueada: false, sesionToken: null, bloqueadaEn: null })
      .where(eq(mesas.id, pedido.mesaId));
  }

  const resumen = await obtenerPedidoResumen(id);
  if (resumen) emitirPedidoActualizado(resumen);

  res.json(resumen);
});

export default router;

import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { pagos, pedidos } from '../db/schema.js';
import { auth } from '../middleware/auth.js';
import { obtenerPedidoResumen } from '../services/pedidos.js';
import { emitirComandaNueva } from '../socket/index.js';

const router = Router();

const pagoSchema = z.object({
  pedidoId: z.number().int().positive(),
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia']),
});

/**
 * Caja cobra el pedido. Esto cambia el estado a "recibido" y dispara
 * la comanda hacia la cocina por Socket.IO.
 */
router.post('/', auth(['cajero', 'admin']), async (req, res) => {
  const parsed = pagoSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Datos de pago inválidos' });
    return;
  }

  const [pedido] = await db
    .select()
    .from(pedidos)
    .where(eq(pedidos.id, parsed.data.pedidoId))
    .limit(1);

  if (!pedido) {
    res.status(404).json({ error: 'Pedido no encontrado' });
    return;
  }

  if (pedido.estado !== 'pendiente_pago') {
    res.status(409).json({ error: 'El pedido ya fue pagado o no está pendiente de pago' });
    return;
  }

  await db.insert(pagos).values({
    pedidoId: pedido.id,
    metodo: parsed.data.metodo,
    monto: pedido.total,
    estado: 'pagado',
    registradoPor: req.user?.sub ?? null,
  });

  await db
    .update(pedidos)
    .set({ estado: 'recibido', pagadoEn: new Date() })
    .where(eq(pedidos.id, pedido.id));

  const resumen = await obtenerPedidoResumen(pedido.id);
  if (resumen) emitirComandaNueva(resumen);

  res.status(201).json(resumen);
});

router.get('/pedido/:pedidoId', auth(['cajero', 'admin']), async (req, res) => {
  const rows = await db
    .select()
    .from(pagos)
    .where(eq(pagos.pedidoId, Number(req.params.pedidoId)));
  res.json(rows);
});

export default router;

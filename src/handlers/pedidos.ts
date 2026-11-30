import type { IncomingMessage, ServerResponse } from 'node:http';
import { and, desc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { mesas, pagos, pedidoDetalles, pedidos, productos } from '../db/schema';
import { requiereAuth } from '../lib/auth';
import { header, json, leerBody, param } from '../lib/http';
import { obtenerPedidoResumen } from '../lib/pedidos';
import { validarSesionMesa } from '../lib/sesion';

const esquemaCrear = z.object({
  token: z.string().min(1),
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

const esquemaEstado = z.object({
  estado: z.enum(['recibido', 'en_preparacion', 'listo', 'entregado']),
});

export async function crearPedido(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const parsed = esquemaCrear.safeParse(await leerBody(req));
  if (!parsed.success) return json(res, { error: 'Pedido no válido' }, 400);

  const acceso = await validarSesionMesa(req, parsed.data.token);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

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
      return json(res, { error: `El producto ${item.productoId} no está disponible` }, 400);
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
    .values({
      mesaId: acceso.mesa.id,
      total: total.toFixed(2),
      sesionToken: acceso.mesa.sesionToken,
    })
    .returning();
  await db.insert(pedidoDetalles).values(lineas.map((l) => ({ ...l, pedidoId: pedido.id })));

  json(res, await obtenerPedidoResumen(pedido.id), 201);
}

export async function pedidosDeMesa(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = await validarSesionMesa(req, param(req, 'token'));
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  // Solo los pedidos hechos en la sesión actual (lo que pidió "ahora").
  // Si la mesa está libre no hay sesión activa, devolvemos lista vacía.
  const tokenSesion = header(req, 'x-sesion-mesa').trim();
  const tokenAnterior = header(req, 'x-sesion-anterior').trim();
  const tokens = [tokenSesion, tokenAnterior].filter(Boolean);
  if (tokens.length === 0) return json(res, []);

  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(
      and(
        eq(pedidos.mesaId, acceso.mesa.id),
        inArray(pedidos.sesionToken, tokens),
      ),
    )
    .orderBy(desc(pedidos.id))
    .limit(20);

  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  json(res, resumenes.filter(Boolean));
}

/** Historial completo de una mesa, solo para cocina/admin/mozo. */
export async function historialMesa(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cocina', 'admin', 'mozo']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const tokenMesa = param(req, 'token');
  const [mesa] = await db.select().from(mesas).where(eq(mesas.token, tokenMesa)).limit(1);
  if (!mesa) return json(res, { error: 'Mesa no encontrada' }, 404);

  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(eq(pedidos.mesaId, mesa.id))
    .orderBy(desc(pedidos.id))
    .limit(100);

  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  json(res, { mesa: mesa.numero, pedidos: resumenes.filter(Boolean) });
}

export async function pedidosPendientes(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cajero', 'admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(eq(pedidos.estado, 'pendiente_pago'))
    .orderBy(pedidos.id);

  json(res, (await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)))).filter(Boolean));
}

export async function pedidosCocina(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cocina', 'admin', 'mozo']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const rows = await db
    .select({ id: pedidos.id })
    .from(pedidos)
    .where(inArray(pedidos.estado, ['pagado', 'recibido', 'en_preparacion', 'listo']))
    .orderBy(pedidos.id);

  json(res, (await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)))).filter(Boolean));
}

export async function getPedido(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const resumen = await obtenerPedidoResumen(Number(param(req, 'id')));
  if (!resumen) return json(res, { error: 'Pedido no encontrado' }, 404);
  json(res, resumen);
}

export async function cambiarEstado(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cocina', 'admin', 'mozo']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const parsed = esquemaEstado.safeParse(await leerBody(req));
  if (!parsed.success) return json(res, { error: 'Estado no válido' }, 400);

  // ENTREGADO: liberamos la mesa pero NO desvinculamos los pedidos de su
  // sesión, para que el comensal pueda seguir viendo su boleta y sus pedidos.
  // Reparto de responsabilidades:
  // - Cocina: recibido → en_preparacion → listo (nunca entrega).
  // - Mozo: solo marca entregado (no puede iniciar la preparación).
  if (acceso.usuario.rol === 'cocina' && parsed.data.estado === 'entregado') {
    return json(res, { error: 'La entrega la registra el mozo' }, 403);
  }
  if (acceso.usuario.rol === 'mozo' && parsed.data.estado !== 'entregado') {
    return json(res, { error: 'El mozo solo puede marcar pedidos como entregados' }, 403);
  }

  const id = Number(param(req, 'id'));
  const [pedido] = await db
    .update(pedidos)
    .set({ estado: parsed.data.estado })
    .where(eq(pedidos.id, id))
    .returning();

  if (!pedido) return json(res, { error: 'Pedido no encontrado' }, 404);

  if (parsed.data.estado === 'entregado') {
    // Solo liberamos la mesa; los pedidos conservan su sesión para que el
    // comensal pueda seguir viendo entregas y boletas de esa sesión.
    await db
      .update(mesas)
      .set({ bloqueada: false, sesionToken: null, bloqueadaEn: null })
      .where(eq(mesas.id, pedido.mesaId));
  }

  json(res, await obtenerPedidoResumen(id));
}

/** Borra un pedido y sus detalles/pagos (solo cajero y admin). */
export async function eliminarPedido(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cajero', 'admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const id = Number(param(req, 'id'));
  if (!Number.isInteger(id) || id <= 0) return json(res, { error: 'Pedido no válido' }, 400);

  const [pedido] = await db.select().from(pedidos).where(eq(pedidos.id, id)).limit(1);
  if (!pedido) return json(res, { error: 'Pedido no encontrado' }, 404);

  await db.delete(pagos).where(eq(pagos.pedidoId, id));
  await db.delete(pedidoDetalles).where(eq(pedidoDetalles.pedidoId, id));
  await db.delete(pedidos).where(eq(pedidos.id, id));

  json(res, { ok: true, id, eliminado: true });
}

import type { IncomingMessage, ServerResponse } from 'node:http';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { pagos, pedidos } from '../db/schema';
import { requiereAuth } from '../lib/auth';
import { json, leerBody, param } from '../lib/http';
import { obtenerPedidoResumen } from '../lib/pedidos';

const esquemaPago = z.object({
  pedidoId: z.number().int().positive(),
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia']),
});

export async function pagar(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cajero', 'admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const parsed = esquemaPago.safeParse(await leerBody(req));
  if (!parsed.success) return json(res, { error: 'Datos de pago inválidos' }, 400);

  const [pedido] = await db
    .select()
    .from(pedidos)
    .where(eq(pedidos.id, parsed.data.pedidoId))
    .limit(1);

  if (!pedido) return json(res, { error: 'Pedido no encontrado' }, 404);
  if (pedido.estado !== 'pendiente_pago') {
    return json(res, { error: 'El pedido ya fue pagado o no está pendiente de pago' }, 409);
  }

  await db.insert(pagos).values({
    pedidoId: pedido.id,
    metodo: parsed.data.metodo,
    monto: pedido.total,
    estado: 'pagado',
    registradoPor: acceso.usuario.sub,
  });
  await db
    .update(pedidos)
    .set({ estado: 'recibido', pagadoEn: new Date() })
    .where(eq(pedidos.id, pedido.id));

  json(res, await obtenerPedidoResumen(pedido.id), 201);
}

export async function pagosPorPedido(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['cajero', 'admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const rows = await db
    .select()
    .from(pagos)
    .where(eq(pagos.pedidoId, Number(param(req, 'pedidoId'))));
  json(res, rows);
}

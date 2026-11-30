import type { IncomingMessage, ServerResponse } from 'node:http';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { pagos, pedidos } from '../db/schema';
import { requiereAuth } from '../lib/auth';
import { json, leerBody, param } from '../lib/http';
import { obtenerPedidoResumen } from '../lib/pedidos';
import { metodosDisponibles, procesadores } from '../services/pagos/adaptadores';
import type { MetodoPago } from '../services/pagos/tipos';

const esquemaPago = z.object({
  pedidoId: z.number().int().positive(),
  metodo: z.enum(['efectivo', 'tarjeta', 'transferencia', 'yape', 'plin']),
  referencia: z.string().max(60).optional(),
  tokenTarjeta: z.string().max(300).optional(),
  email: z.string().email().optional(),
  documento: z.string().max(20).optional(),
});

/** Catálogo de microservicios de pago y si están configurados con credenciales reales. */
export function metodosPago(req: IncomingMessage, res: ServerResponse): void {
  const acceso = requiereAuth(req, ['cajero', 'admin', 'mozo']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);
  json(res, metodosDisponibles);
}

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

  // Delegamos al microservicio correspondiente (Yape / transferencia / tarjeta / efectivo).
  const procesador = procesadores[parsed.data.metodo as MetodoPago];
  const resultado = await procesador.iniciar({
    pedidoId: pedido.id,
    monto: Number(pedido.total),
    referencia: parsed.data.referencia,
    tokenTarjeta: parsed.data.tokenTarjeta,
    email: parsed.data.email,
    documento: parsed.data.documento,
  });

  if (!resultado.ok || resultado.estado === 'rechazado') {
    return json(res, { error: resultado.mensaje, transaccion: resultado }, 402);
  }

  await db.insert(pagos).values({
    pedidoId: pedido.id,
    metodo: parsed.data.metodo,
    monto: pedido.total,
    transaccionId: resultado.transaccionId,
    detalle: resultado.detalle ? JSON.stringify(resultado.detalle) : null,
    estado: 'pagado',
    registradoPor: acceso.usuario.sub,
  });
  await db
    .update(pedidos)
    .set({ estado: 'recibido', pagadoEn: new Date() })
    .where(eq(pedidos.id, pedido.id));

  json(
    res,
    {
      ...(await obtenerPedidoResumen(pedido.id)),
      transaccion: resultado,
    },
    201,
  );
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

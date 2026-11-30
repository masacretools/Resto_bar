import { desc, eq } from 'drizzle-orm';
import { db } from '../db';
import { mesas, pagos, pedidoDetalles, pedidos, productos } from '../db/schema';
import type { EstadoPedido, MetodoPago, PedidoResumen } from './types';

export async function obtenerPedidoResumen(pedidoId: number): Promise<PedidoResumen | null> {
  const [row] = await db
    .select({
      id: pedidos.id,
      estado: pedidos.estado,
      total: pedidos.total,
      creadoEn: pedidos.creadoEn,
      pagadoEn: pedidos.pagadoEn,
      mesaNumero: mesas.numero,
      mesaToken: mesas.token,
    })
    .from(pedidos)
    .innerJoin(mesas, eq(pedidos.mesaId, mesas.id))
    .where(eq(pedidos.id, pedidoId))
    .limit(1);

  if (!row) return null;

  const items = await db
    .select({
      id: pedidoDetalles.id,
      productoNombre: productos.nombre,
      cantidad: pedidoDetalles.cantidad,
      precioUnitario: pedidoDetalles.precioUnitario,
      notas: pedidoDetalles.notas,
    })
    .from(pedidoDetalles)
    .innerJoin(productos, eq(pedidoDetalles.productoId, productos.id))
    .where(eq(pedidoDetalles.pedidoId, pedidoId));

  const [pago] = await db
    .select()
    .from(pagos)
    .where(eq(pagos.pedidoId, pedidoId))
    .orderBy(desc(pagos.id))
    .limit(1);

  return {
    id: row.id,
    estado: row.estado as EstadoPedido,
    total: row.total,
    creadoEn: new Date(row.creadoEn).toISOString(),
    pagadoEn: row.pagadoEn ? new Date(row.pagadoEn).toISOString() : null,
    mesaNumero: row.mesaNumero,
    mesaToken: row.mesaToken,
    items,
    pago: pago
      ? {
          metodo: pago.metodo as MetodoPago,
          monto: pago.monto,
          transaccionId: pago.transaccionId,
          registradoEn: new Date(pago.creadoEn).toISOString(),
        }
      : null,
  };
}

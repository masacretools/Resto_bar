import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { mesas, pedidoDetalles, pedidos, productos } from '../db/schema.js';
import type { EstadoPedido, PedidoResumen } from '../types.js';

export async function obtenerPedidoResumen(pedidoId: number): Promise<PedidoResumen | null> {
  const [row] = await db
    .select({
      id: pedidos.id,
      estado: pedidos.estado,
      total: pedidos.total,
      creadoEn: pedidos.creadoEn,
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

  return {
    id: row.id,
    estado: row.estado as EstadoPedido,
    total: row.total,
    creadoEn: new Date(row.creadoEn).toISOString(),
    mesaNumero: row.mesaNumero,
    mesaToken: row.mesaToken,
    items,
  };
}

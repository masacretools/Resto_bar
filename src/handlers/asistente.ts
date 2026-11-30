import type { IncomingMessage, ServerResponse } from 'node:http';
import { count, desc, eq, sql } from 'drizzle-orm';
import { db } from '../db';
import { categorias, pedidoDetalles, productos } from '../db/schema';
import { json } from '../lib/http';

/** Datos que alimentan al asistente virtual del comensal. */
export async function datosAsistente(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const cats = await db.select().from(categorias).orderBy(categorias.orden);
  const prods = await db
    .select({
      id: productos.id,
      nombre: productos.nombre,
      descripcion: productos.descripcion,
      ingredientes: productos.ingredientes,
      alergenos: productos.alergenos,
      precio: productos.precio,
      categoriaId: productos.categoriaId,
      disponible: productos.disponible,
    })
    .from(productos)
    .where(eq(productos.disponible, true))
    .orderBy(productos.id);

  // Plato más pedido: suma de cantidades en todos los detalle de pedido.
  const masPedido = await db
    .select({
      productoId: pedidoDetalles.productoId,
      nombre: productos.nombre,
      unidades: sql<number>`coalesce(sum(${pedidoDetalles.cantidad}), 0)`,
    })
    .from(pedidoDetalles)
    .innerJoin(productos, eq(pedidoDetalles.productoId, productos.id))
    .groupBy(pedidoDetalles.productoId, productos.nombre)
    .orderBy(desc(sql`sum(${pedidoDetalles.cantidad})`))
    .limit(1);

  // Total de pedidos registrados (para saber si hay "más pedido" real).
  const [totales] = await db.select({ n: count() }).from(pedidoDetalles);

  json(res, {
    categorias: cats.map((c) => ({ id: c.id, nombre: c.nombre })),
    productos: prods,
    masPedido: totales?.n && totales.n > 0 ? (masPedido[0] ?? null) : null,
  });
}

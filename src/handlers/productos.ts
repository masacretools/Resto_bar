import type { IncomingMessage, ServerResponse } from 'node:http';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { categorias, productos } from '../db/schema';
import { requiereAuth } from '../lib/auth';
import { json, leerBody, param } from '../lib/http';

const esquemaCrear = z.object({
  categoriaId: z.number().int().positive(),
  nombre: z.string().min(1).max(120),
  descripcion: z.string().max(500).optional().nullable(),
  ingredientes: z.string().max(500).optional().nullable(),
  precio: z.string().regex(/^\d+(\.\d{1,2})?$/),
  alergenos: z.string().max(200).optional().nullable(),
  imagenUrl: z.string().optional().nullable(),
  disponible: z.boolean().optional(),
});

const esquemaActualizar = esquemaCrear.partial();

async function listado() {
  return db
    .select({
      id: productos.id,
      categoriaId: productos.categoriaId,
      categoriaNombre: categorias.nombre,
      nombre: productos.nombre,
      descripcion: productos.descripcion,
      ingredientes: productos.ingredientes,
      precio: productos.precio,
      alergenos: productos.alergenos,
      imagenUrl: productos.imagenUrl,
      disponible: productos.disponible,
    })
    .from(productos)
    .innerJoin(categorias, eq(productos.categoriaId, categorias.id))
    .orderBy(asc(productos.categoriaId), asc(productos.id));
}

export async function listarProductos(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['admin', 'cocina']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);
  json(res, await listado());
}

export async function crearProducto(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['admin', 'cocina']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const parsed = esquemaCrear.safeParse(await leerBody(req));
  if (!parsed.success) return json(res, { error: 'Datos de producto inválidos' }, 400);

  const [creado] = await db.insert(productos).values(parsed.data).returning();
  json(res, creado, 201);
}

export async function actualizarProducto(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['admin', 'cocina']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const parsed = esquemaActualizar.safeParse(await leerBody(req));
  if (!parsed.success) return json(res, { error: 'Datos de producto inválidos' }, 400);

  const [actualizado] = await db
    .update(productos)
    .set(parsed.data)
    .where(eq(productos.id, Number(param(req, 'id'))))
    .returning();

  if (!actualizado) return json(res, { error: 'Producto no encontrado' }, 404);
  json(res, actualizado);
}

import type { IncomingMessage, ServerResponse } from 'node:http';
import { asc, eq } from 'drizzle-orm';
import { db } from '../db';
import { categorias, productos } from '../db/schema';
import { json } from '../lib/http';

export async function getCarta(_req: IncomingMessage, res: ServerResponse): Promise<void> {
  const cats = await db.select().from(categorias).orderBy(asc(categorias.orden));
  const prods = await db
    .select()
    .from(productos)
    .where(eq(productos.disponible, true))
    .orderBy(asc(productos.id));

  json(
    res,
    cats.map((c) => ({
      ...c,
      productos: prods.filter((p) => p.categoriaId === c.id),
    })),
  );
}

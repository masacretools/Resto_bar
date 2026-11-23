import { asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/index.js';
import { categorias, productos } from '../db/schema.js';

const router = Router();

/** Carta pública: categorías con sus productos disponibles. */
router.get('/', async (_req, res) => {
  const cats = await db.select().from(categorias).orderBy(asc(categorias.orden));
  const prods = await db
    .select()
    .from(productos)
    .where(eq(productos.disponible, true))
    .orderBy(asc(productos.id));

  res.json(
    cats.map((c) => ({
      ...c,
      productos: prods.filter((p) => p.categoriaId === c.id),
    })),
  );
});

export default router;

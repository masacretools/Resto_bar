import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../src/db';
import { categorias, mesas, productos, usuarios } from '../src/db/schema';

async function main() {
  console.log('🌱 Ejecutando seed inicial...');

  const passwordHash = await bcrypt.hash('123456', 10);

  await db
    .insert(usuarios)
    .values([
      { nombre: 'Administrador', email: 'admin@restaurante.com', passwordHash, rol: 'admin' },
      { nombre: 'Cajero', email: 'caja@restaurante.com', passwordHash, rol: 'cajero' },
      { nombre: 'Cocina', email: 'cocina@restaurante.com', passwordHash, rol: 'cocina' },
      { nombre: 'Mozo', email: 'mozo@restaurante.com', passwordHash, rol: 'mozo' },
    ])
    .onConflictDoNothing();

  let cats = await db.select().from(categorias);
  if (cats.length === 0) {
    cats = await db
      .insert(categorias)
      .values([
        { nombre: 'Entradas', orden: 1 },
        { nombre: 'Platos principales', orden: 2 },
        { nombre: 'Postres', orden: 3 },
        { nombre: 'Bebidas', orden: 4 },
      ])
      .returning();
  }

  const productosSemilla = [
    {
      categoriaId: cats[0].id,
      nombre: 'Ceviche de pescado',
      descripcion: 'Pescado fresco marinado en limón, cilantro y ají amarillo',
      ingredientes: 'Pescado fresco, limón, cilantro, ají amarillo, cebolla roja, sal',
      precio: '28.00',
      alergenos: 'Pescado',
    },
    {
      categoriaId: cats[0].id,
      nombre: 'Papa rellena',
      descripcion: 'Papa rellena de carne, huevo y aceitunas',
      ingredientes: 'Papa, carne de res, huevo, aceitunas, cebolla, comino, sal',
      precio: '18.00',
      alergenos: 'Huevo',
    },
    {
      categoriaId: cats[1].id,
      nombre: 'Lomo saltado',
      descripcion: 'Lomo salteado con cebolla, tomate y papas fritas',
      ingredientes: 'Lomo de res, cebolla, tomate, papa, ají amarillo, soja, cilantro',
      precio: '42.00',
      alergenos: 'Soja',
    },
    {
      categoriaId: cats[1].id,
      nombre: 'Ajiaco de pollo',
      descripcion: 'Ajiaco criollo con pollo y papas nativas',
      ingredientes: 'Pollo, papa nativa, ají amarillo, cebolla, ajo, huacatay, caldo',
      precio: '36.00',
      alergenos: null,
    },
    {
      categoriaId: cats[2].id,
      nombre: 'Crema volta',
      descripcion: 'Crema de leche con dulce de leche y maní',
      ingredientes: 'Crema de leche, dulce de leche, maní, azúcar',
      precio: '16.00',
      alergenos: 'Lácteos, maní',
    },
    {
      categoriaId: cats[3].id,
      nombre: 'Chicha morada',
      descripcion: 'Bebida de maíz morado, 500 ml',
      ingredientes: 'Maíz morado, piña, canela, clavo, azúcar, limón',
      precio: '9.00',
      alergenos: null,
    },
  ];

  // Inserta los productos nuevos y actualiza ingredientes/precios de los que ya existen.
  for (const producto of productosSemilla) {
    const [existente] = await db
      .select({ id: productos.id })
      .from(productos)
      .where(eq(productos.nombre, producto.nombre))
      .limit(1);

    if (existente) {
      await db
        .update(productos)
        .set({
          descripcion: producto.descripcion,
          ingredientes: producto.ingredientes,
          precio: producto.precio,
          alergenos: producto.alergenos,
        })
        .where(eq(productos.id, existente.id));
    } else {
      await db.insert(productos).values(producto);
    }
  }

  const mesasExistentes = await db.select().from(mesas).limit(1);
  if (mesasExistentes.length === 0) {
    const valores = Array.from({ length: 10 }, (_, i) => ({
      numero: String(i + 1).padStart(2, '0'),
      token: randomBytes(24).toString('hex'),
    }));
    await db.insert(mesas).values(valores);
  }

  const todasLasMesas = await db.select().from(mesas).orderBy(mesas.numero);
  const base = process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000';

  console.log('✅ Seed listo.');
  console.log('Usuarios: admin@restaurante.com / caja@restaurante.com / cocina@restaurante.com / mozo@restaurante.com');
  console.log('Contraseña para todos: 123456');
  console.log('\nQR de mesas (URL pública):');
  for (const mesa of todasLasMesas) {
    console.log(`  Mesa ${mesa.numero}: ${base}/mesa/${mesa.token}`);
  }
}

main()
  .catch((error) => {
    console.error('❌ Error en el seed:', error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });

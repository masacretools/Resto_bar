import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db } from '../src/db';
import { categorias, mesas, productos, usuarios } from '../src/db/schema';

/** Fotos de Unsplash (URLs estables). Solo los platos/cócteles más representativos llevan imagen. */
const img = (id: string) =>
  `https://images.unsplash.com/${id}?w=600&h=420&fit=crop&auto=format&q=80`;

const FOTOS = {
  ceviche: img('photo-1519708227418-c8fd9a32b7a2'),
  papaRellena: img('photo-1601050690597-df0568f70950'),
  causa: img('photo-1540189549336-e6e99c3679fe'),
  anticuchos: img('photo-1529193591184-b1d58069ecdd'),
  lomoSaltado: img('photo-1544025162-d76694265947'),
  ajiaco: img('photo-1547592180-85f173990554'),
  cremaVolta: img('photo-1488477181946-6428a0291777'),
  brownie: img('photo-1606313564200-e75d5e30476c'),
  piscoSour: img('photo-1470337458703-46ad1756a187'),
  mojito: img('photo-1551538827-9c037cb4f32a'),
  margarita: img('photo-1513558161293-cdaf765ed2fd'),
  negroni: img('photo-1551024709-8f23befc6f87'),
  sangria: img('photo-1556679343-c7306c1976bc'),
};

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

  const categoriasSemilla = [
    { nombre: 'Entradas', orden: 1, icono: '🥗' },
    { nombre: 'Platos principales', orden: 2, icono: '🍽️' },
    { nombre: 'Postres', orden: 3, icono: '🍰' },
    { nombre: 'Cócteles', orden: 4, icono: '🍸' },
    { nombre: 'Bebidas', orden: 5, icono: '🥤' },
    { nombre: 'Cervezas', orden: 6, icono: '🍺' },
  ];

  // Inserta categorías nuevas; las existentes conservan su id.
  const categoriasExistentes = await db.select().from(categorias);
  const porNombre = new Map(categoriasExistentes.map((c) => [c.nombre, c.id]));
  for (const cat of categoriasSemilla) {
    if (porNombre.has(cat.nombre)) continue;
    const [insertada] = await db
      .insert(categorias)
      .values({ nombre: cat.nombre, orden: cat.orden })
      .returning();
    porNombre.set(cat.nombre, insertada.id);
  }
  const id = (nombre: string) => porNombre.get(nombre)!;

  type ProductoSemilla = {
    categoriaId: number;
    nombre: string;
    descripcion: string;
    ingredientes: string;
    precio: string;
    alergenos: string | null;
    imagenUrl?: string;
  };

  const productosSemilla: ProductoSemilla[] = [
    // ---------- Entradas ----------
    {
      categoriaId: id('Entradas'),
      nombre: 'Ceviche de pescado',
      descripcion: 'Pescado fresco marinado en limón, cilantro y ají amarillo',
      ingredientes: 'Pescado fresco, limón, cilantro, ají amarillo, cebolla roja, sal',
      precio: '28.00',
      alergenos: 'Pescado',
      imagenUrl: FOTOS.ceviche,
    },
    {
      categoriaId: id('Entradas'),
      nombre: 'Papa rellena',
      descripcion: 'Papa rellena de carne, huevo y aceitunas',
      ingredientes: 'Papa, carne de res, huevo, aceitunas, cebolla, comino, sal',
      precio: '18.00',
      alergenos: 'Huevo',
      imagenUrl: FOTOS.papaRellena,
    },
    {
      categoriaId: id('Entradas'),
      nombre: 'Causa rellena de pollo',
      descripcion: 'Causa de papa amarilla con pollo y mayonesa de ají',
      ingredientes: 'Papa amarilla, pollo, mayonesa, ají amarillo, limón, aceitunas',
      precio: '22.00',
      alergenos: 'Huevo',
      imagenUrl: FOTOS.causa,
    },
    {
      categoriaId: id('Entradas'),
      nombre: 'Anticuchos de corazón',
      descripcion: 'Brochetas de corazón de res marinadas y a la parrilla',
      ingredientes: 'Corazón de res, ají panca, ajo, comino, vinagre, papa, choclo',
      precio: '26.00',
      alergenos: null,
      imagenUrl: FOTOS.anticuchos,
    },
    {
      categoriaId: id('Entradas'),
      nombre: 'Choclo con queso',
      descripcion: 'Choclo grande cocido con queso fresco y mantequilla',
      ingredientes: 'Choclo, queso fresco, mantequilla, sal',
      precio: '14.00',
      alergenos: 'Lácteos',
    },
    {
      categoriaId: id('Entradas'),
      nombre: 'Empanadas de horno',
      descripcion: 'Tres empanadas de carne especiada (unidad)',
      ingredientes: 'Harina, carne de res, cebolla, huevo, aceitunas, ají, comino',
      precio: '12.00',
      alergenos: 'Gluten, huevo',
    },

    // ---------- Platos principales ----------
    {
      categoriaId: id('Platos principales'),
      nombre: 'Lomo saltado',
      descripcion: 'Lomo salteado con cebolla, tomate y papas fritas',
      ingredientes: 'Lomo de res, cebolla, tomate, papa, ají amarillo, soja, cilantro',
      precio: '42.00',
      alergenos: 'Soja',
      imagenUrl: FOTOS.lomoSaltado,
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Ajiaco de pollo',
      descripcion: 'Ajiaco criollo con pollo y papas nativas',
      ingredientes: 'Pollo, papa nativa, ají amarillo, cebolla, ajo, huacatay, caldo',
      precio: '36.00',
      alergenos: null,
      imagenUrl: FOTOS.ajiaco,
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Pollo a la brasa',
      descripcion: 'Pollo marinado a la brasa con papas fritas y ensalada (1/4)',
      ingredientes: 'Pollo, ají, ajo, limón, papa, lechuga, tomate',
      precio: '39.00',
      alergenos: null,
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Seco de res',
      descripcion: 'Seco de res con frijoles, arroz y plátano frito',
      ingredientes: 'Res, frijol, arroz, plátano, cilantro, ají, cebolla',
      precio: '38.00',
      alergenos: null,
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Pescado frito',
      descripcion: 'Pescado frito dorado con arroz, papa y salsa criolla',
      ingredientes: 'Pescado, arroz, papa, cebolla, limón, ají, harina',
      precio: '40.00',
      alergenos: 'Pescado, gluten',
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Lasaña de la casa',
      descripcion: 'Capas de pasta, ragú de res y bechamel gratinada',
      ingredientes: 'Pasta, carne de res, tomate, leche, mantequilla, queso, harina',
      precio: '37.00',
      alergenos: 'Gluten, lácteos, huevo',
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Hamburguesa Sabores',
      descripcion: 'Medallón de res 180 g, queso, lechuga y salsa de la casa',
      ingredientes: 'Carne de res, pan, queso, lechuga, tomate, mayonesa, mostaza',
      precio: '32.00',
      alergenos: 'Gluten, lácteos, huevo',
    },
    {
      categoriaId: id('Platos principales'),
      nombre: 'Pizza margherita',
      descripcion: 'Salsa de tomate, mozzarella fresca y albahaca',
      ingredientes: 'Harina, tomate, mozzarella, albahaca, aceite de oliva',
      precio: '34.00',
      alergenos: 'Gluten, lácteos',
    },

    // ---------- Postres ----------
    {
      categoriaId: id('Postres'),
      nombre: 'Crema volta',
      descripcion: 'Crema de leche con dulce de leche y maní',
      ingredientes: 'Crema de leche, dulce de leche, maní, azúcar',
      precio: '16.00',
      alergenos: 'Lácteos, maní',
      imagenUrl: FOTOS.cremaVolta,
    },
    {
      categoriaId: id('Postres'),
      nombre: 'Brownie con helado',
      descripcion: 'Brownie de chocolate tibio con helado de vainilla',
      ingredientes: 'Chocolate, mantequilla, huevo, harina, azúcar, helado',
      precio: '19.00',
      alergenos: 'Gluten, huevo, lácteos',
      imagenUrl: FOTOS.brownie,
    },
    {
      categoriaId: id('Postres'),
      nombre: 'Flan casero',
      descripcion: 'Flan de leche con caramelo casero',
      ingredientes: 'Leche, huevo, azúcar, vainilla, caramelo',
      precio: '15.00',
      alergenos: 'Lácteos, huevo',
    },
    {
      categoriaId: id('Postres'),
      nombre: 'Helado de lucuma',
      descripcion: 'Bola de helado artesanal de lúcuma',
      ingredientes: 'Lúcuma, leche, crema, azúcar',
      precio: '14.00',
      alergenos: 'Lácteos',
    },

    // ---------- Cócteles ----------
    {
      categoriaId: id('Cócteles'),
      nombre: 'Pisco Sour',
      descripcion: 'Pisco, limón, jarabe y espuma de clara. El clásico.',
      ingredientes: 'Pisco, limón, jarabe de azúcar, clara de huevo, hielo, amargo',
      precio: '24.00',
      alergenos: 'Huevo',
      imagenUrl: FOTOS.piscoSour,
    },
    {
      categoriaId: id('Cócteles'),
      nombre: 'Mojito',
      descripcion: 'Ron blanco, menta fresca, limón y soda',
      ingredientes: 'Ron blanco, menta, limón, azúcar, soda, hielo',
      precio: '22.00',
      alergenos: null,
      imagenUrl: FOTOS.mojito,
    },
    {
      categoriaId: id('Cócteles'),
      nombre: 'Margarita',
      descripcion: 'Tequila, triple seco y limón con sal en el borde',
      ingredientes: 'Tequila, triple seco, limón, jarabe, sal, hielo',
      precio: '24.00',
      alergenos: null,
      imagenUrl: FOTOS.margarita,
    },
    {
      categoriaId: id('Cócteles'),
      nombre: 'Negroni',
      descripcion: 'Gin, vermouth rojo y Campari. Amargo y elegante.',
      ingredientes: 'Gin, vermouth rojo, Campari, naranja, hielo',
      precio: '26.00',
      alergenos: null,
      imagenUrl: FOTOS.negroni,
    },
    {
      categoriaId: id('Cócteles'),
      nombre: 'Sangría de la casa',
      descripcion: 'Vino tinto, frutas de estación y un toque de brandy',
      ingredientes: 'Vino tinto, naranja, limón, piña, brandy, azúcar, hielo',
      precio: '23.00',
      alergenos: null,
      imagenUrl: FOTOS.sangria,
    },
    {
      categoriaId: id('Cócteles'),
      nombre: 'Whisky sour',
      descripcion: 'Whisky, limón y jarabe con espuma suave',
      ingredientes: 'Whisky, limón, jarabe, clara de huevo, hielo',
      precio: '27.00',
      alergenos: 'Huevo',
    },

    // ---------- Bebidas ----------
    {
      categoriaId: id('Bebidas'),
      nombre: 'Chicha morada',
      descripcion: 'Bebida de maíz morado, 500 ml',
      ingredientes: 'Maíz morado, piña, canela, clavo, azúcar, limón',
      precio: '9.00',
      alergenos: null,
    },
    {
      categoriaId: id('Bebidas'),
      nombre: 'Limonada natural',
      descripcion: 'Limón exprimido, agua y azúcar, 500 ml',
      ingredientes: 'Limón, agua, azúcar, hielo, menta',
      precio: '9.00',
      alergenos: null,
    },
    {
      categoriaId: id('Bebidas'),
      nombre: 'Gaseosa',
      descripcion: 'Lata de 330 ml (cola, naranja o limón)',
      ingredientes: 'Agua carbonatada, azúcar, saborizantes, colorantes',
      precio: '6.00',
      alergenos: null,
    },
    {
      categoriaId: id('Bebidas'),
      nombre: 'Agua mineral',
      descripcion: 'Botella de 500 ml',
      ingredientes: 'Agua mineral natural',
      precio: '5.00',
      alergenos: null,
    },

    // ---------- Cervezas ----------
    {
      categoriaId: id('Cervezas'),
      nombre: 'Cerveza rubia',
      descripcion: 'Cerveza lager bien fría, 330 ml',
      ingredientes: 'Malta, agua, lúpulo, levadura',
      precio: '12.00',
      alergenos: 'Gluten',
    },
    {
      categoriaId: id('Cervezas'),
      nombre: 'Cerveza negra',
      descripcion: 'Cerveza tipo stout, 330 ml',
      ingredientes: 'Malta tostada, agua, lúpulo, levadura',
      precio: '13.00',
      alergenos: 'Gluten',
    },
  ];

  // Inserta los productos nuevos y actualiza los existentes por nombre.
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
          ...(producto.imagenUrl ? { imagenUrl: producto.imagenUrl } : {}),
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

  const totalProductos = await db.select({ id: productos.id }).from(productos);
  console.log('✅ Seed listo.');
  console.log(`   ${categoriasSemilla.length} categorías · ${totalProductos.length} productos`);
  console.log('Usuarios: admin@restaurante.com / caja@restaurante.com / cocina@restaurante.com / mozo@restaurante.com');
  console.log('Contraseña para todos: 123456');
}

main()
  .catch((error) => {
    console.error('❌ Error en el seed:', error);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });

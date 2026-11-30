import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const rolEnum = pgEnum('rol', ['admin', 'cajero', 'cocina', 'mozo']);

export const estadoPedidoEnum = pgEnum('estado_pedido', [
  'pendiente_pago',
  'pagado',
  'recibido',
  'en_preparacion',
  'listo',
  'entregado',
]);

export const metodoPagoEnum = pgEnum('metodo_pago', ['efectivo', 'tarjeta', 'transferencia', 'yape', 'plin']);

export const estadoPagoEnum = pgEnum('estado_pago', ['pendiente', 'pagado']);

export const mesas = pgTable('mesas', {
  id: serial('id').primaryKey(),
  numero: varchar('numero', { length: 10 }).notNull().unique(),
  token: varchar('token', { length: 64 }).notNull().unique(),
  activa: boolean('activa').notNull().default(true),
  bloqueada: boolean('bloqueada').notNull().default(false),
  sesionToken: varchar('sesion_token', { length: 64 }),
  bloqueadaEn: timestamp('bloqueada_en', { withTimezone: true }),
  creadaEn: timestamp('creada_en', { withTimezone: true }).notNull().defaultNow(),
});

export const categorias = pgTable('categorias', {
  id: serial('id').primaryKey(),
  nombre: varchar('nombre', { length: 80 }).notNull(),
  orden: integer('orden').notNull().default(0),
});

export const productos = pgTable(
  'productos',
  {
    id: serial('id').primaryKey(),
    categoriaId: integer('categoria_id')
      .notNull()
      .references(() => categorias.id),
    nombre: varchar('nombre', { length: 120 }).notNull(),
    descripcion: text('descripcion'),
    ingredientes: text('ingredientes'),
    precio: numeric('precio', { precision: 10, scale: 2 }).notNull(),
    disponible: boolean('disponible').notNull().default(true),
    alergenos: text('alergenos'),
    imagenUrl: text('imagen_url'),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('productos_categoria_idx').on(t.categoriaId)],
);

export const usuarios = pgTable('usuarios', {
  id: serial('id').primaryKey(),
  nombre: varchar('nombre', { length: 100 }).notNull(),
  email: varchar('email', { length: 150 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  rol: rolEnum('rol').notNull().default('cajero'),
  activo: boolean('activo').notNull().default(true),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
});

export const pedidos = pgTable(
  'pedidos',
  {
    id: serial('id').primaryKey(),
    mesaId: integer('mesa_id')
      .notNull()
      .references(() => mesas.id),
    estado: estadoPedidoEnum('estado').notNull().default('pendiente_pago'),
    total: numeric('total', { precision: 10, scale: 2 }).notNull().default('0'),
    // Une cada pedido con la sesión del QR que lo creó. Al liberar la mesa se
    // borran los pedidos de esa sesión (no queremos historial para el comensal).
    sesionToken: varchar('sesion_token', { length: 64 }),
    creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
    pagadoEn: timestamp('pagado_en', { withTimezone: true }),
  },
  (t) => [index('pedidos_estado_idx').on(t.estado)],
);

export const pedidoDetalles = pgTable('pedido_detalles', {
  id: serial('id').primaryKey(),
  pedidoId: integer('pedido_id')
    .notNull()
    .references(() => pedidos.id, { onDelete: 'cascade' }),
  productoId: integer('producto_id')
    .notNull()
    .references(() => productos.id),
  cantidad: integer('cantidad').notNull(),
  precioUnitario: numeric('precio_unitario', { precision: 10, scale: 2 }).notNull(),
  notas: text('notas'),
});

export const pagos = pgTable('pagos', {
  id: serial('id').primaryKey(),
  pedidoId: integer('pedido_id')
    .notNull()
    .references(() => pedidos.id),
  metodo: metodoPagoEnum('metodo').notNull(),
  monto: numeric('monto', { precision: 10, scale: 2 }).notNull(),
  /** Id de transacción devuelto por el microservicio (o DEMO-...). */
  transaccionId: varchar('transaccion_id', { length: 80 }),
  detalle: text('detalle'),
  estado: estadoPagoEnum('estado').notNull().default('pagado'),
  registradoPor: integer('registrado_por').references(() => usuarios.id),
  creadoEn: timestamp('creado_en', { withTimezone: true }).notNull().defaultNow(),
});

export const mesasRelations = relations(mesas, ({ many }) => ({
  pedidos: many(pedidos),
}));

export const categoriasRelations = relations(categorias, ({ many }) => ({
  productos: many(productos),
}));

export const productosRelations = relations(productos, ({ one, many }) => ({
  categoria: one(categorias, {
    fields: [productos.categoriaId],
    references: [categorias.id],
  }),
  detalles: many(pedidoDetalles),
}));

export const usuariosRelations = relations(usuarios, ({ many }) => ({
  pagos: many(pagos),
}));

export const pedidosRelations = relations(pedidos, ({ one, many }) => ({
  mesa: one(mesas, { fields: [pedidos.mesaId], references: [mesas.id] }),
  detalles: many(pedidoDetalles),
  pagos: many(pagos),
}));

export const pedidoDetallesRelations = relations(pedidoDetalles, ({ one }) => ({
  pedido: one(pedidos, { fields: [pedidoDetalles.pedidoId], references: [pedidos.id] }),
  producto: one(productos, { fields: [pedidoDetalles.productoId], references: [productos.id] }),
}));

export const pagosRelations = relations(pagos, ({ one }) => ({
  pedido: one(pedidos, { fields: [pagos.pedidoId], references: [pedidos.id] }),
  registradoPor: one(usuarios, { fields: [pagos.registradoPor], references: [usuarios.id] }),
}));

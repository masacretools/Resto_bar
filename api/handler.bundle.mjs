var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/handlers/asistente.ts
import { count, desc, eq, sql as sql2 } from "drizzle-orm";

// src/db/index.ts
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

// src/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  categorias: () => categorias,
  categoriasRelations: () => categoriasRelations,
  estadoPagoEnum: () => estadoPagoEnum,
  estadoPedidoEnum: () => estadoPedidoEnum,
  mesas: () => mesas,
  mesasRelations: () => mesasRelations,
  metodoPagoEnum: () => metodoPagoEnum,
  pagos: () => pagos,
  pagosRelations: () => pagosRelations,
  pedidoDetalles: () => pedidoDetalles,
  pedidoDetallesRelations: () => pedidoDetallesRelations,
  pedidos: () => pedidos,
  pedidosRelations: () => pedidosRelations,
  productos: () => productos,
  productosRelations: () => productosRelations,
  rolEnum: () => rolEnum,
  usuarios: () => usuarios,
  usuariosRelations: () => usuariosRelations
});
import { relations } from "drizzle-orm";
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
  varchar
} from "drizzle-orm/pg-core";
var rolEnum = pgEnum("rol", ["admin", "cajero", "cocina", "mozo"]);
var estadoPedidoEnum = pgEnum("estado_pedido", [
  "pendiente_pago",
  "pagado",
  "recibido",
  "en_preparacion",
  "listo",
  "entregado"
]);
var metodoPagoEnum = pgEnum("metodo_pago", ["efectivo", "tarjeta", "transferencia", "yape", "plin"]);
var estadoPagoEnum = pgEnum("estado_pago", ["pendiente", "pagado"]);
var mesas = pgTable("mesas", {
  id: serial("id").primaryKey(),
  numero: varchar("numero", { length: 10 }).notNull().unique(),
  token: varchar("token", { length: 64 }).notNull().unique(),
  activa: boolean("activa").notNull().default(true),
  bloqueada: boolean("bloqueada").notNull().default(false),
  sesionToken: varchar("sesion_token", { length: 64 }),
  bloqueadaEn: timestamp("bloqueada_en", { withTimezone: true }),
  creadaEn: timestamp("creada_en", { withTimezone: true }).notNull().defaultNow()
});
var categorias = pgTable("categorias", {
  id: serial("id").primaryKey(),
  nombre: varchar("nombre", { length: 80 }).notNull(),
  orden: integer("orden").notNull().default(0)
});
var productos = pgTable(
  "productos",
  {
    id: serial("id").primaryKey(),
    categoriaId: integer("categoria_id").notNull().references(() => categorias.id),
    nombre: varchar("nombre", { length: 120 }).notNull(),
    descripcion: text("descripcion"),
    ingredientes: text("ingredientes"),
    precio: numeric("precio", { precision: 10, scale: 2 }).notNull(),
    disponible: boolean("disponible").notNull().default(true),
    alergenos: text("alergenos"),
    imagenUrl: text("imagen_url"),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow()
  },
  (t) => [index("productos_categoria_idx").on(t.categoriaId)]
);
var usuarios = pgTable("usuarios", {
  id: serial("id").primaryKey(),
  nombre: varchar("nombre", { length: 100 }).notNull(),
  email: varchar("email", { length: 150 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  rol: rolEnum("rol").notNull().default("cajero"),
  activo: boolean("activo").notNull().default(true),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow()
});
var pedidos = pgTable(
  "pedidos",
  {
    id: serial("id").primaryKey(),
    mesaId: integer("mesa_id").notNull().references(() => mesas.id),
    estado: estadoPedidoEnum("estado").notNull().default("pendiente_pago"),
    total: numeric("total", { precision: 10, scale: 2 }).notNull().default("0"),
    // Une cada pedido con la sesión del QR que lo creó. Al liberar la mesa se
    // borran los pedidos de esa sesión (no queremos historial para el comensal).
    sesionToken: varchar("sesion_token", { length: 64 }),
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
    pagadoEn: timestamp("pagado_en", { withTimezone: true })
  },
  (t) => [index("pedidos_estado_idx").on(t.estado)]
);
var pedidoDetalles = pgTable("pedido_detalles", {
  id: serial("id").primaryKey(),
  pedidoId: integer("pedido_id").notNull().references(() => pedidos.id, { onDelete: "cascade" }),
  productoId: integer("producto_id").notNull().references(() => productos.id),
  cantidad: integer("cantidad").notNull(),
  precioUnitario: numeric("precio_unitario", { precision: 10, scale: 2 }).notNull(),
  notas: text("notas")
});
var pagos = pgTable("pagos", {
  id: serial("id").primaryKey(),
  pedidoId: integer("pedido_id").notNull().references(() => pedidos.id),
  metodo: metodoPagoEnum("metodo").notNull(),
  monto: numeric("monto", { precision: 10, scale: 2 }).notNull(),
  /** Id de transacción devuelto por el microservicio (o DEMO-...). */
  transaccionId: varchar("transaccion_id", { length: 80 }),
  detalle: text("detalle"),
  estado: estadoPagoEnum("estado").notNull().default("pagado"),
  registradoPor: integer("registrado_por").references(() => usuarios.id),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow()
});
var mesasRelations = relations(mesas, ({ many }) => ({
  pedidos: many(pedidos)
}));
var categoriasRelations = relations(categorias, ({ many }) => ({
  productos: many(productos)
}));
var productosRelations = relations(productos, ({ one, many }) => ({
  categoria: one(categorias, {
    fields: [productos.categoriaId],
    references: [categorias.id]
  }),
  detalles: many(pedidoDetalles)
}));
var usuariosRelations = relations(usuarios, ({ many }) => ({
  pagos: many(pagos)
}));
var pedidosRelations = relations(pedidos, ({ one, many }) => ({
  mesa: one(mesas, { fields: [pedidos.mesaId], references: [mesas.id] }),
  detalles: many(pedidoDetalles),
  pagos: many(pagos)
}));
var pedidoDetallesRelations = relations(pedidoDetalles, ({ one }) => ({
  pedido: one(pedidos, { fields: [pedidoDetalles.pedidoId], references: [pedidos.id] }),
  producto: one(productos, { fields: [pedidoDetalles.productoId], references: [productos.id] })
}));
var pagosRelations = relations(pagos, ({ one }) => ({
  pedido: one(pedidos, { fields: [pagos.pedidoId], references: [pedidos.id] }),
  registradoPor: one(usuarios, { fields: [pagos.registradoPor], references: [usuarios.id] })
}));

// src/db/index.ts
var url = process.env.DATABASE_URL;
if (!url) {
  throw new Error(
    "Falta DATABASE_URL. Config\xFArala en Project Settings \u2192 Environment Variables de Vercel (y aplica Production/Preview/Development) y vuelve a desplegar."
  );
}
var sql = neon(url);
var db = drizzle(sql, { schema: schema_exports });

// src/lib/http.ts
function json(res, data, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}
async function leerBody(req) {
  const previo = req.body;
  if (previo && typeof previo === "object")
    return previo;
  const partes = [];
  for await (const parte of req)
    partes.push(Buffer.from(parte));
  if (partes.length === 0)
    return {};
  try {
    return JSON.parse(Buffer.concat(partes).toString("utf8"));
  } catch {
    return {};
  }
}
function param(req, nombre) {
  const r = req;
  const valor = r.params?.[nombre] ?? r.query?.[nombre];
  if (valor !== void 0) {
    return Array.isArray(valor) ? String(valor[0] ?? "") : String(valor);
  }
  try {
    return new URL(req.url ?? "/", "http://localhost").searchParams.get(nombre) ?? "";
  } catch {
    return "";
  }
}
function header(req, nombre) {
  const valor = req.headers[nombre.toLowerCase()];
  return Array.isArray(valor) ? String(valor[0] ?? "") : String(valor ?? "");
}
function urlBase(req) {
  const configurada = process.env.PUBLIC_WEB_URL?.trim();
  const esLocal = !configurada || /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(configurada) || configurada.startsWith("http:");
  if (!esLocal)
    return configurada.replace(/\/+$/, "");
  const proto = header(req, "x-forwarded-proto").split(",")[0].trim() || "http";
  const host = header(req, "x-forwarded-host").split(",")[0].trim() || header(req, "host").split(",")[0].trim();
  return host && !/localhost|127\.0\.0\.1/i.test(host) ? `${proto}://${host}` : "http://localhost:3000";
}

// src/handlers/asistente.ts
async function datosAsistente(_req, res) {
  const cats = await db.select().from(categorias).orderBy(categorias.orden);
  const prods = await db.select({
    id: productos.id,
    nombre: productos.nombre,
    descripcion: productos.descripcion,
    ingredientes: productos.ingredientes,
    alergenos: productos.alergenos,
    precio: productos.precio,
    categoriaId: productos.categoriaId,
    disponible: productos.disponible
  }).from(productos).where(eq(productos.disponible, true)).orderBy(productos.id);
  const masPedido = await db.select({
    productoId: pedidoDetalles.productoId,
    nombre: productos.nombre,
    unidades: sql2`coalesce(sum(${pedidoDetalles.cantidad}), 0)`
  }).from(pedidoDetalles).innerJoin(productos, eq(pedidoDetalles.productoId, productos.id)).groupBy(pedidoDetalles.productoId, productos.nombre).orderBy(desc(sql2`sum(${pedidoDetalles.cantidad})`)).limit(1);
  const [totales] = await db.select({ n: count() }).from(pedidoDetalles);
  json(res, {
    categorias: cats.map((c) => ({ id: c.id, nombre: c.nombre })),
    productos: prods,
    masPedido: totales?.n && totales.n > 0 ? masPedido[0] ?? null : null
  });
}

// src/handlers/auth.ts
import bcrypt from "bcryptjs";
import { eq as eq2 } from "drizzle-orm";
import { z } from "zod";

// src/lib/auth.ts
import jwt from "jsonwebtoken";
function secret() {
  const valor = process.env.JWT_SECRET;
  if (!valor)
    throw new Error("Falta JWT_SECRET en las variables de entorno");
  return valor;
}
function signToken(user) {
  return jwt.sign({ sub: user.id, nombre: user.nombre, rol: user.rol }, secret(), {
    expiresIn: "12h"
  });
}
function verificarToken(token) {
  try {
    return jwt.verify(token, secret());
  } catch {
    return null;
  }
}
function requiereAuth(req, roles) {
  const cabecera = header(req, "authorization");
  if (!cabecera.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "No autenticado" };
  }
  const usuario = verificarToken(cabecera.slice(7));
  if (!usuario) {
    return { ok: false, status: 401, error: "Token inv\xE1lido o expirado" };
  }
  if (roles && !roles.includes(usuario.rol)) {
    return { ok: false, status: 403, error: "Sin permisos para esta acci\xF3n" };
  }
  return { ok: true, usuario };
}

// src/handlers/auth.ts
var esquemaLogin = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});
async function login(req, res) {
  const parsed = esquemaLogin.safeParse(await leerBody(req));
  if (!parsed.success) {
    json(res, { error: "Correo o contrase\xF1a inv\xE1lidos" }, 400);
    return;
  }
  const email = parsed.data.email.toLowerCase().trim();
  const [user] = await db.select().from(usuarios).where(eq2(usuarios.email, email)).limit(1);
  if (!user || !user.activo || !await bcrypt.compare(parsed.data.password, user.passwordHash)) {
    json(res, { error: "Credenciales incorrectas" }, 401);
    return;
  }
  json(res, {
    token: signToken(user),
    usuario: { id: user.id, nombre: user.nombre, rol: user.rol }
  });
}
function me(req, res) {
  const acceso = requiereAuth(req);
  if (!acceso.ok) {
    json(res, { error: acceso.error }, acceso.status);
    return;
  }
  json(res, { usuario: acceso.usuario });
}

// src/handlers/cloudinary.ts
import { createHash } from "node:crypto";
function firmar(req, res) {
  if (req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET");
    res.end(JSON.stringify({ error: "M\xE9todo no permitido" }));
    return;
  }
  const acceso = requiereAuth(req, ["admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return json(res, { error: "Cloudinary no est\xE1 configurado en las variables de entorno" }, 503);
  }
  const folder = process.env.CLOUDINARY_FOLDER ?? "restaurante";
  const timestamp2 = Math.floor(Date.now() / 1e3);
  const firma = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp2}${apiSecret}`).digest("hex");
  json(res, { cloudName, apiKey, timestamp: timestamp2, folder, signature: firma });
}

// src/handlers/carta.ts
import { asc, eq as eq3 } from "drizzle-orm";
async function getCarta(_req, res) {
  const cats = await db.select().from(categorias).orderBy(asc(categorias.orden));
  const prods = await db.select().from(productos).where(eq3(productos.disponible, true)).orderBy(asc(productos.id));
  json(
    res,
    cats.map((c) => ({
      ...c,
      productos: prods.filter((p) => p.categoriaId === c.id)
    }))
  );
}

// src/handlers/health.ts
function health(_req, res) {
  json(res, {
    ok: true,
    servicio: "resto-bar-api",
    database: Boolean(process.env.DATABASE_URL),
    jwt: Boolean(process.env.JWT_SECRET),
    publicUrl: Boolean(process.env.PUBLIC_WEB_URL),
    cloudinary: Boolean(process.env.CLOUDINARY_CLOUD_NAME)
  });
}

// src/handlers/mesas.ts
import { randomBytes } from "node:crypto";
import { eq as eq4 } from "drizzle-orm";
import QRCode from "qrcode";
function urlPublica(req, token) {
  return `${urlBase(req)}/mesa/${token}`;
}
async function buscar(token) {
  const [mesa] = await db.select().from(mesas).where(eq4(mesas.token, token)).limit(1);
  return mesa;
}
async function listarMesas(req, res) {
  const acceso = requiereAuth(req, ["admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  json(res, await db.select().from(mesas).orderBy(mesas.numero));
}
async function todosLosQR(req, res) {
  const acceso = requiereAuth(req);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const filas = await db.select().from(mesas).orderBy(mesas.numero);
  const forzada = new URL(req.url ?? "/", "http://localhost").searchParams.get("url")?.trim().replace(/\/+$/, "") ?? "";
  const base = /^https?:\/\//i.test(forzada) ? forzada : urlBase(req);
  const resultado = await Promise.all(
    filas.map(async (mesa) => {
      const url2 = `${base}/mesa/${mesa.token}`;
      const qr = await QRCode.toDataURL(url2, { width: 320, margin: 1 });
      return {
        id: mesa.id,
        numero: mesa.numero,
        token: mesa.token,
        bloqueada: mesa.bloqueada,
        url: url2,
        qr
      };
    })
  );
  json(res, resultado);
}
async function crearMesa(req, res) {
  const acceso = requiereAuth(req, ["admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const cuerpo = await leerBody(req);
  const numero = String(cuerpo.numero ?? "").trim();
  if (!numero)
    return json(res, { error: "El n\xFAmero de mesa es requerido" }, 400);
  const token = randomBytes(24).toString("hex");
  const [mesa] = await db.insert(mesas).values({ numero, token }).returning();
  const url2 = urlPublica(req, mesa.token);
  const qr = await QRCode.toDataURL(url2, { width: 320, margin: 1 });
  json(res, { ...mesa, url: url2, qr }, 201);
}
async function mesaDemo(req, res) {
  const activas = await db.select().from(mesas).orderBy(mesas.numero);
  const mesa = activas.find((m) => m.activa && !m.bloqueada);
  if (!mesa)
    return json(res, { error: "No hay mesas disponibles en este momento" }, 404);
  json(res, { numero: mesa.numero, token: mesa.token, url: urlPublica(req, mesa.token) });
}
async function getMesa(req, res) {
  const mesa = await buscar(param(req, "token"));
  if (!mesa || !mesa.activa)
    return json(res, { error: "Mesa no encontrada" }, 404);
  const sesion = header(req, "x-sesion-mesa").trim();
  json(res, {
    id: mesa.id,
    numero: mesa.numero,
    token: mesa.token,
    bloqueada: mesa.bloqueada,
    sesionToken: mesa.bloqueada && sesion === mesa.sesionToken ? mesa.sesionToken : null
  });
}
async function abrirSesion(req, res) {
  const mesa = await buscar(param(req, "token"));
  if (!mesa || !mesa.activa)
    return json(res, { error: "Mesa no encontrada" }, 404);
  const cuerpo = await leerBody(req);
  const recibido = String(cuerpo.sesionToken ?? "").trim();
  if (mesa.bloqueada) {
    if (recibido && recibido === mesa.sesionToken) {
      return json(res, { sesionToken: recibido, numero: mesa.numero });
    }
    return json(
      res,
      {
        error: "Esta mesa ya tiene un comensal activo. Si eres t\xFA, vuelve a abrir el enlace desde tu celular original.",
        ocupada: true
      },
      409
    );
  }
  const sesionToken = randomBytes(24).toString("hex");
  await db.update(mesas).set({ bloqueada: true, sesionToken, bloqueadaEn: /* @__PURE__ */ new Date() }).where(eq4(mesas.id, mesa.id));
  json(res, { sesionToken, numero: mesa.numero });
}
async function liberarMesa(req, res) {
  const acceso = requiereAuth(req, ["cajero", "admin", "mozo"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const mesa = await buscar(param(req, "token"));
  if (!mesa)
    return json(res, { error: "Mesa no encontrada" }, 404);
  await db.update(mesas).set({ bloqueada: false, sesionToken: null, bloqueadaEn: null }).where(eq4(mesas.id, mesa.id));
  json(res, { ok: true, numero: mesa.numero });
}
async function qrMesa(req, res) {
  const acceso = requiereAuth(req, ["admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const mesa = await buscar(param(req, "token"));
  if (!mesa)
    return json(res, { error: "Mesa no encontrada" }, 404);
  const url2 = urlPublica(req, mesa.token);
  const qr = await QRCode.toDataURL(url2, { width: 320, margin: 1 });
  json(res, { url: url2, qr });
}

// src/handlers/pagos.ts
import { eq as eq6 } from "drizzle-orm";
import { z as z2 } from "zod";

// src/lib/pedidos.ts
import { desc as desc2, eq as eq5 } from "drizzle-orm";
async function obtenerPedidoResumen(pedidoId) {
  const [row] = await db.select({
    id: pedidos.id,
    estado: pedidos.estado,
    total: pedidos.total,
    creadoEn: pedidos.creadoEn,
    pagadoEn: pedidos.pagadoEn,
    mesaNumero: mesas.numero,
    mesaToken: mesas.token
  }).from(pedidos).innerJoin(mesas, eq5(pedidos.mesaId, mesas.id)).where(eq5(pedidos.id, pedidoId)).limit(1);
  if (!row)
    return null;
  const items = await db.select({
    id: pedidoDetalles.id,
    productoNombre: productos.nombre,
    cantidad: pedidoDetalles.cantidad,
    precioUnitario: pedidoDetalles.precioUnitario,
    notas: pedidoDetalles.notas
  }).from(pedidoDetalles).innerJoin(productos, eq5(pedidoDetalles.productoId, productos.id)).where(eq5(pedidoDetalles.pedidoId, pedidoId));
  const [pago] = await db.select().from(pagos).where(eq5(pagos.pedidoId, pedidoId)).orderBy(desc2(pagos.id)).limit(1);
  return {
    id: row.id,
    estado: row.estado,
    total: row.total,
    creadoEn: new Date(row.creadoEn).toISOString(),
    pagadoEn: row.pagadoEn ? new Date(row.pagadoEn).toISOString() : null,
    mesaNumero: row.mesaNumero,
    mesaToken: row.mesaToken,
    items,
    pago: pago ? {
      metodo: pago.metodo,
      monto: pago.monto,
      transaccionId: pago.transaccionId,
      registradoEn: new Date(pago.creadoEn).toISOString()
    } : null
  };
}

// src/services/pagos/adaptadores.ts
import { randomBytes as randomBytes2 } from "node:crypto";

// src/services/pagos/pasarelas.ts
function pasarelaTarjeta() {
  if (process.env.MERCADOPAGO_ACCESS_TOKEN?.trim())
    return "mercadopago";
  if (process.env.NIUBIZ_ACCESS_TOKEN?.trim() || process.env.NIUBIZ_API_KEY?.trim())
    return "niubiz";
  return null;
}
var ServicioMercadoPago = class {
  metodo = "tarjeta";
  nombre = "Mercado Pago";
  async iniciar(s) {
    const token = process.env.MERCADOPAGO_ACCESS_TOKEN?.trim();
    if (!token) {
      return {
        ok: false,
        proveedor: this.metodo,
        transaccionId: "",
        estado: "rechazado",
        pasarela: "mercadopago",
        mensaje: "Falta MERCADOPAGO_ACCESS_TOKEN en las variables de entorno"
      };
    }
    if (!s.tokenTarjeta) {
      return {
        ok: false,
        proveedor: this.metodo,
        transaccionId: "",
        estado: "rechazado",
        pasarela: "mercadopago",
        mensaje: "Falta el token de tarjeta generado en el frontend"
      };
    }
    try {
      const res = await fetch("https://api.mercadopago.com/v1/payments", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
          "X-Idempotency-Key": `pedido-${s.pedidoId}-${s.referencia ?? ""}`
        },
        body: JSON.stringify({
          transaction_amount: s.monto,
          description: `Pedido #${s.pedidoId} - Restaurante Sabores`,
          payment_method_id: "visa",
          token: s.tokenTarjeta,
          external_reference: `pedido-${s.pedidoId}`,
          payer: { email: s.email ?? "cliente@restaurante.com" }
        }),
        signal: AbortSignal.timeout(15e3)
      });
      const data = await res.json().catch(() => ({}));
      const aprobado = data.status === "approved" || data.status === "pending";
      return {
        ok: res.ok && aprobado,
        proveedor: this.metodo,
        transaccionId: data.id ? String(data.id) : "",
        estado: data.status === "approved" ? "pagado" : data.status === "pending" ? "pendiente" : "rechazado",
        pasarela: "mercadopago",
        mensaje: data.status_detail ?? data.message ?? (res.ok ? "Pago registrado" : "Pago rechazado")
      };
    } catch (error) {
      return {
        ok: false,
        proveedor: this.metodo,
        transaccionId: "",
        estado: "rechazado",
        pasarela: "mercadopago",
        mensaje: error instanceof Error ? error.message : "No se pudo contactar con Mercado Pago"
      };
    }
  }
};
var ServicioNiubiz = class {
  metodo = "tarjeta";
  nombre = "Niubiz";
  async iniciar(s) {
    const token = process.env.NIUBIZ_ACCESS_TOKEN?.trim();
    if (!token) {
      return {
        ok: false,
        proveedor: this.metodo,
        transaccionId: "",
        estado: "rechazado",
        pasarela: "niubiz",
        mensaje: "Falta NIUBIZ_ACCESS_TOKEN en las variables de entorno"
      };
    }
    if (!s.tokenTarjeta) {
      return {
        ok: false,
        proveedor: this.metodo,
        transaccionId: "",
        estado: "rechazado",
        pasarela: "niubiz",
        mensaje: "Falta el token de tarjeta generado con la sessionKey de Niubiz"
      };
    }
    try {
      const res = await fetch("https://apisaltpay.niubiz.com.pe/payment/authorize", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          channel: "web",
          capture: true,
          amount: s.monto.toFixed(2),
          currency: "PEN",
          cardToken: s.tokenTarjeta,
          externalReference: `pedido-${s.pedidoId}`
        }),
        signal: AbortSignal.timeout(15e3)
      });
      const data = await res.json().catch(() => ({}));
      const aprobado = data.status === "Aprobada" || data.status === "APROBADA" || data.status === "approved";
      return {
        ok: res.ok && aprobado,
        proveedor: this.metodo,
        transaccionId: data.transactionId ?? "",
        estado: aprobado ? "pagado" : "rechazado",
        pasarela: "niubiz",
        mensaje: data.description ?? (aprobado ? "Pago aprobado" : "Pago rechazado")
      };
    } catch (error) {
      return {
        ok: false,
        proveedor: this.metodo,
        transaccionId: "",
        estado: "rechazado",
        pasarela: "niubiz",
        mensaje: error instanceof Error ? error.message : "No se pudo contactar con Niubiz"
      };
    }
  }
};

// src/services/pagos/adaptadores.ts
var demo = (metodo) => `DEMO-${metodo.toUpperCase()}-${randomBytes2(4).toString("hex").toUpperCase()}`;
var configurado = (nombre) => Boolean(process.env[nombre]?.trim());
var ServicioYape = class {
  metodo = "yape";
  nombre = "Yape";
  async iniciar(s) {
    const url2 = process.env.YAPE_API_URL?.trim();
    const token = process.env.YAPE_API_TOKEN?.trim();
    if (url2 && token) {
      try {
        const res = await fetch(url2, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: s.monto, reference: s.referencia ?? `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(1e4)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            ok: false,
            proveedor: this.metodo,
            transaccionId: "",
            estado: "rechazado",
            mensaje: data.message ?? "Yape rechaz\xF3 el cobro"
          };
        }
        return {
          ok: true,
          proveedor: this.metodo,
          transaccionId: data.id ?? demo(this.metodo),
          estado: data.status === "completed" ? "pagado" : "pendiente",
          mensaje: "Pago con Yape registrado",
          detalle: { referencia: s.referencia ?? "" }
        };
      } catch (error) {
        return {
          ok: false,
          proveedor: this.metodo,
          transaccionId: "",
          estado: "rechazado",
          mensaje: error instanceof Error ? error.message : "No se pudo contactar con Yape"
        };
      }
    }
    return {
      ok: true,
      proveedor: this.metodo,
      transaccionId: demo(this.metodo),
      estado: "pagado",
      mensaje: "Yape registrado (modo demostraci\xF3n). Configura YAPE_API_URL para cobros reales.",
      detalle: { referencia: s.referencia ?? "" }
    };
  }
};
var ServicioTransferencia = class {
  metodo = "transferencia";
  nombre = "Transferencia";
  async iniciar(s) {
    const url2 = process.env.TRANSFERENCIA_API_URL?.trim();
    const token = process.env.TRANSFERENCIA_API_TOKEN?.trim();
    if (url2 && token) {
      try {
        const res = await fetch(url2, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: s.monto, reference: s.referencia ?? `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(1e4)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            ok: false,
            proveedor: this.metodo,
            transaccionId: "",
            estado: "rechazado",
            mensaje: data.message ?? "La transferencia fue rechazada"
          };
        }
        return {
          ok: true,
          proveedor: this.metodo,
          transaccionId: data.id ?? demo(this.metodo),
          estado: "pagado",
          mensaje: "Transferencia verificada",
          detalle: { banco: data.banco ?? "", referencia: s.referencia ?? "" }
        };
      } catch (error) {
        return {
          ok: false,
          proveedor: this.metodo,
          transaccionId: "",
          estado: "rechazado",
          mensaje: error instanceof Error ? error.message : "No se pudo verificar la transferencia"
        };
      }
    }
    return {
      ok: true,
      proveedor: this.metodo,
      transaccionId: demo(this.metodo),
      estado: "pagado",
      mensaje: "Transferencia registrada (modo demostraci\xF3n).",
      detalle: { banco: process.env.BANCO_NOMBRE ?? "", referencia: s.referencia ?? "" }
    };
  }
};
var ServicioTarjeta = class {
  metodo = "tarjeta";
  nombre = "Tarjeta";
  async iniciar(s) {
    const pasarela = pasarelaTarjeta();
    if (pasarela === "mercadopago")
      return new ServicioMercadoPago().iniciar(s);
    if (pasarela === "niubiz")
      return new ServicioNiubiz().iniciar(s);
    const url2 = process.env.TARJETA_API_URL?.trim();
    const key = process.env.TARJETA_API_KEY?.trim();
    if (url2 && key) {
      try {
        const res = await fetch(url2, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
          body: JSON.stringify({ amount: s.monto, currency: "PEN", reference: `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(1e4)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            ok: false,
            proveedor: this.metodo,
            transaccionId: "",
            estado: "rechazado",
            mensaje: data.message ?? "La tarjeta fue rechazada"
          };
        }
        return {
          ok: true,
          proveedor: this.metodo,
          transaccionId: data.id ?? demo(this.metodo),
          estado: data.status === "paid" ? "pagado" : "pendiente",
          mensaje: "Pago con tarjeta aprobado",
          detalle: { ultimos: data.last4 ? `\u2022\u2022\u2022\u2022 ${data.last4}` : "" }
        };
      } catch (error) {
        return {
          ok: false,
          proveedor: this.metodo,
          transaccionId: "",
          estado: "rechazado",
          mensaje: error instanceof Error ? error.message : "No se pudo procesar la tarjeta"
        };
      }
    }
    return {
      ok: true,
      proveedor: this.metodo,
      transaccionId: demo(this.metodo),
      estado: "pagado",
      mensaje: "Tarjeta registrada (modo demostraci\xF3n). Configura TARJETA_API_URL para cobros reales."
    };
  }
};
var ServicioEfectivo = class {
  metodo = "efectivo";
  nombre = "Efectivo";
  async iniciar(s) {
    return {
      ok: true,
      proveedor: this.metodo,
      transaccionId: demo(this.metodo),
      estado: "pagado",
      mensaje: "Pago en efectivo registrado en caja",
      detalle: { referencia: s.referencia ?? "" }
    };
  }
};
var ServicioPlin = class {
  metodo = "plin";
  nombre = "Plin";
  async iniciar(s) {
    const url2 = process.env.PLIN_API_URL?.trim();
    const token = process.env.PLIN_API_TOKEN?.trim();
    if (url2 && token) {
      try {
        const res = await fetch(url2, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ amount: s.monto, reference: s.referencia ?? `pedido-${s.pedidoId}` }),
          signal: AbortSignal.timeout(1e4)
        });
        const data = await res.json().catch(() => ({}));
        return {
          ok: res.ok,
          proveedor: this.metodo,
          transaccionId: data.id ?? demo(this.metodo),
          estado: res.ok ? "pagado" : "rechazado",
          pasarela: "manual",
          mensaje: data.message ?? (res.ok ? "Plin verificado" : "Plin rechazado")
        };
      } catch (error) {
        return {
          ok: false,
          proveedor: this.metodo,
          transaccionId: "",
          estado: "rechazado",
          mensaje: error instanceof Error ? error.message : "No se pudo verificar Plin"
        };
      }
    }
    return {
      ok: true,
      proveedor: this.metodo,
      transaccionId: demo(this.metodo),
      estado: "pagado",
      mensaje: "Plin registrado por n\xFAmero de operaci\xF3n (modo demostraci\xF3n).",
      detalle: { referencia: s.referencia ?? "" }
    };
  }
};
var procesadores = {
  efectivo: new ServicioEfectivo(),
  yape: new ServicioYape(),
  plin: new ServicioPlin(),
  transferencia: new ServicioTransferencia(),
  tarjeta: new ServicioTarjeta()
};
var metodosDisponibles = Object.values(procesadores).map((p) => ({
  metodo: p.metodo,
  nombre: p.metodo === "tarjeta" && pasarelaTarjeta() === "mercadopago" ? "Tarjeta \xB7 Mercado Pago" : p.metodo === "tarjeta" && pasarelaTarjeta() === "niubiz" ? "Tarjeta \xB7 Niubiz" : p.nombre,
  configurado: p.metodo === "efectivo" || p.metodo === "yape" && configurado("YAPE_API_URL") || p.metodo === "plin" && configurado("PLIN_API_URL") || p.metodo === "transferencia" && configurado("TRANSFERENCIA_API_URL") || p.metodo === "tarjeta" && Boolean(pasarelaTarjeta() || configurado("TARJETA_API_URL"))
}));

// src/handlers/pagos.ts
var esquemaPago = z2.object({
  pedidoId: z2.number().int().positive(),
  metodo: z2.enum(["efectivo", "tarjeta", "transferencia", "yape", "plin"]),
  referencia: z2.string().max(60).optional(),
  tokenTarjeta: z2.string().max(300).optional(),
  email: z2.string().email().optional(),
  documento: z2.string().max(20).optional()
});
function metodosPago(req, res) {
  const acceso = requiereAuth(req, ["cajero", "admin", "mozo"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  json(res, metodosDisponibles);
}
async function pagar(req, res) {
  const acceso = requiereAuth(req, ["cajero", "admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const parsed = esquemaPago.safeParse(await leerBody(req));
  if (!parsed.success)
    return json(res, { error: "Datos de pago inv\xE1lidos" }, 400);
  const [pedido] = await db.select().from(pedidos).where(eq6(pedidos.id, parsed.data.pedidoId)).limit(1);
  if (!pedido)
    return json(res, { error: "Pedido no encontrado" }, 404);
  if (pedido.estado !== "pendiente_pago") {
    return json(res, { error: "El pedido ya fue pagado o no est\xE1 pendiente de pago" }, 409);
  }
  const procesador = procesadores[parsed.data.metodo];
  const resultado = await procesador.iniciar({
    pedidoId: pedido.id,
    monto: Number(pedido.total),
    referencia: parsed.data.referencia,
    tokenTarjeta: parsed.data.tokenTarjeta,
    email: parsed.data.email,
    documento: parsed.data.documento
  });
  if (!resultado.ok || resultado.estado === "rechazado") {
    return json(res, { error: resultado.mensaje, transaccion: resultado }, 402);
  }
  await db.insert(pagos).values({
    pedidoId: pedido.id,
    metodo: parsed.data.metodo,
    monto: pedido.total,
    transaccionId: resultado.transaccionId,
    detalle: resultado.detalle ? JSON.stringify(resultado.detalle) : null,
    estado: "pagado",
    registradoPor: acceso.usuario.sub
  });
  await db.update(pedidos).set({ estado: "recibido", pagadoEn: /* @__PURE__ */ new Date() }).where(eq6(pedidos.id, pedido.id));
  json(
    res,
    {
      ...await obtenerPedidoResumen(pedido.id),
      transaccion: resultado
    },
    201
  );
}
async function pagosPorPedido(req, res) {
  const acceso = requiereAuth(req, ["cajero", "admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const rows = await db.select().from(pagos).where(eq6(pagos.pedidoId, Number(param(req, "pedidoId"))));
  json(res, rows);
}

// src/handlers/pedidos.ts
import { and, desc as desc3, eq as eq8, inArray } from "drizzle-orm";
import { z as z3 } from "zod";

// src/lib/sesion.ts
import { eq as eq7 } from "drizzle-orm";
async function validarSesionMesa(req, tokenMesa) {
  const [mesa] = await db.select().from(mesas).where(eq7(mesas.token, tokenMesa)).limit(1);
  if (!mesa || !mesa.activa) {
    return { ok: false, status: 404, error: "Mesa no encontrada" };
  }
  const sesion = header(req, "x-sesion-mesa").trim();
  if (mesa.bloqueada && (!sesion || sesion !== mesa.sesionToken)) {
    return { ok: false, status: 409, error: "Mesa ocupada por otro comensal" };
  }
  return { ok: true, mesa };
}

// src/handlers/pedidos.ts
var esquemaCrear = z3.object({
  token: z3.string().min(1),
  items: z3.array(
    z3.object({
      productoId: z3.number().int().positive(),
      cantidad: z3.number().int().positive().max(50),
      notas: z3.string().max(200).optional()
    })
  ).min(1)
});
var esquemaEstado = z3.object({
  estado: z3.enum(["recibido", "en_preparacion", "listo", "entregado"])
});
async function crearPedido(req, res) {
  const parsed = esquemaCrear.safeParse(await leerBody(req));
  if (!parsed.success)
    return json(res, { error: "Pedido no v\xE1lido" }, 400);
  const acceso = await validarSesionMesa(req, parsed.data.token);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const ids = parsed.data.items.map((i) => i.productoId);
  const prods = await db.select().from(productos).where(inArray(productos.id, ids));
  const porId = new Map(prods.map((p) => [p.id, p]));
  let total = 0;
  const lineas = [];
  for (const item of parsed.data.items) {
    const producto = porId.get(item.productoId);
    if (!producto || !producto.disponible) {
      return json(res, { error: `El producto ${item.productoId} no est\xE1 disponible` }, 400);
    }
    total += Number(producto.precio) * item.cantidad;
    lineas.push({
      productoId: producto.id,
      cantidad: item.cantidad,
      precioUnitario: producto.precio,
      notas: item.notas
    });
  }
  const [pedido] = await db.insert(pedidos).values({
    mesaId: acceso.mesa.id,
    total: total.toFixed(2),
    sesionToken: acceso.mesa.sesionToken
  }).returning();
  await db.insert(pedidoDetalles).values(lineas.map((l) => ({ ...l, pedidoId: pedido.id })));
  json(res, await obtenerPedidoResumen(pedido.id), 201);
}
async function pedidosDeMesa(req, res) {
  const acceso = await validarSesionMesa(req, param(req, "token"));
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const tokenSesion = header(req, "x-sesion-mesa").trim();
  const tokenAnterior = header(req, "x-sesion-anterior").trim();
  const tokens = [tokenSesion, tokenAnterior].filter(Boolean);
  if (tokens.length === 0)
    return json(res, []);
  const rows = await db.select({ id: pedidos.id }).from(pedidos).where(
    and(
      eq8(pedidos.mesaId, acceso.mesa.id),
      inArray(pedidos.sesionToken, tokens)
    )
  ).orderBy(desc3(pedidos.id)).limit(20);
  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  json(res, resumenes.filter(Boolean));
}
async function historialMesa(req, res) {
  const acceso = requiereAuth(req, ["cocina", "admin", "mozo"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const tokenMesa = param(req, "token");
  const [mesa] = await db.select().from(mesas).where(eq8(mesas.token, tokenMesa)).limit(1);
  if (!mesa)
    return json(res, { error: "Mesa no encontrada" }, 404);
  const rows = await db.select({ id: pedidos.id }).from(pedidos).where(eq8(pedidos.mesaId, mesa.id)).orderBy(desc3(pedidos.id)).limit(100);
  const resumenes = await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)));
  json(res, { mesa: mesa.numero, pedidos: resumenes.filter(Boolean) });
}
async function pedidosPendientes(req, res) {
  const acceso = requiereAuth(req, ["cajero", "admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const rows = await db.select({ id: pedidos.id }).from(pedidos).where(eq8(pedidos.estado, "pendiente_pago")).orderBy(pedidos.id);
  json(res, (await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)))).filter(Boolean));
}
async function pedidosCocina(req, res) {
  const acceso = requiereAuth(req, ["cocina", "admin", "mozo"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const rows = await db.select({ id: pedidos.id }).from(pedidos).where(inArray(pedidos.estado, ["pagado", "recibido", "en_preparacion", "listo"])).orderBy(pedidos.id);
  json(res, (await Promise.all(rows.map((r) => obtenerPedidoResumen(r.id)))).filter(Boolean));
}
async function getPedido(req, res) {
  const acceso = requiereAuth(req);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const resumen = await obtenerPedidoResumen(Number(param(req, "id")));
  if (!resumen)
    return json(res, { error: "Pedido no encontrado" }, 404);
  json(res, resumen);
}
async function cambiarEstado(req, res) {
  const acceso = requiereAuth(req, ["cocina", "admin", "mozo"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const parsed = esquemaEstado.safeParse(await leerBody(req));
  if (!parsed.success)
    return json(res, { error: "Estado no v\xE1lido" }, 400);
  if (acceso.usuario.rol === "cocina" && parsed.data.estado === "entregado") {
    return json(res, { error: "La entrega la registra el mozo" }, 403);
  }
  if (acceso.usuario.rol === "mozo" && parsed.data.estado !== "entregado") {
    return json(res, { error: "El mozo solo puede marcar pedidos como entregados" }, 403);
  }
  const id = Number(param(req, "id"));
  const [pedido] = await db.update(pedidos).set({ estado: parsed.data.estado }).where(eq8(pedidos.id, id)).returning();
  if (!pedido)
    return json(res, { error: "Pedido no encontrado" }, 404);
  if (parsed.data.estado === "entregado") {
    await db.update(mesas).set({ bloqueada: false, sesionToken: null, bloqueadaEn: null }).where(eq8(mesas.id, pedido.mesaId));
  }
  json(res, await obtenerPedidoResumen(id));
}
async function eliminarPedido(req, res) {
  const acceso = requiereAuth(req, ["cajero", "admin"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const id = Number(param(req, "id"));
  if (!Number.isInteger(id) || id <= 0)
    return json(res, { error: "Pedido no v\xE1lido" }, 400);
  const [pedido] = await db.select().from(pedidos).where(eq8(pedidos.id, id)).limit(1);
  if (!pedido)
    return json(res, { error: "Pedido no encontrado" }, 404);
  await db.delete(pagos).where(eq8(pagos.pedidoId, id));
  await db.delete(pedidoDetalles).where(eq8(pedidoDetalles.pedidoId, id));
  await db.delete(pedidos).where(eq8(pedidos.id, id));
  json(res, { ok: true, id, eliminado: true });
}

// src/handlers/productos.ts
import { asc as asc2, eq as eq9 } from "drizzle-orm";
import { z as z4 } from "zod";
var esquemaCrear2 = z4.object({
  categoriaId: z4.number().int().positive(),
  nombre: z4.string().min(1).max(120),
  descripcion: z4.string().max(500).optional().nullable(),
  ingredientes: z4.string().max(500).optional().nullable(),
  precio: z4.string().regex(/^\d+(\.\d{1,2})?$/),
  alergenos: z4.string().max(200).optional().nullable(),
  imagenUrl: z4.string().optional().nullable(),
  disponible: z4.boolean().optional()
});
var esquemaActualizar = esquemaCrear2.partial();
async function listado() {
  return db.select({
    id: productos.id,
    categoriaId: productos.categoriaId,
    categoriaNombre: categorias.nombre,
    nombre: productos.nombre,
    descripcion: productos.descripcion,
    ingredientes: productos.ingredientes,
    precio: productos.precio,
    alergenos: productos.alergenos,
    imagenUrl: productos.imagenUrl,
    disponible: productos.disponible
  }).from(productos).innerJoin(categorias, eq9(productos.categoriaId, categorias.id)).orderBy(asc2(productos.categoriaId), asc2(productos.id));
}
async function listarProductos(req, res) {
  const acceso = requiereAuth(req, ["admin", "cocina"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  json(res, await listado());
}
async function crearProducto(req, res) {
  const acceso = requiereAuth(req, ["admin", "cocina"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const parsed = esquemaCrear2.safeParse(await leerBody(req));
  if (!parsed.success)
    return json(res, { error: "Datos de producto inv\xE1lidos" }, 400);
  const [creado] = await db.insert(productos).values(parsed.data).returning();
  json(res, creado, 201);
}
async function actualizarProducto(req, res) {
  const acceso = requiereAuth(req, ["admin", "cocina"]);
  if (!acceso.ok)
    return json(res, { error: acceso.error }, acceso.status);
  const parsed = esquemaActualizar.safeParse(await leerBody(req));
  if (!parsed.success)
    return json(res, { error: "Datos de producto inv\xE1lidos" }, 400);
  const [actualizado] = await db.update(productos).set(parsed.data).where(eq9(productos.id, Number(param(req, "id")))).returning();
  if (!actualizado)
    return json(res, { error: "Producto no encontrado" }, 404);
  json(res, actualizado);
}

// src/api-handler.ts
var config = { runtime: "nodejs", maxDuration: 10 };
var rutas = [
  { metodo: "GET", partes: ["health"], handler: health },
  { metodo: "GET", partes: ["asistente", "datos"], handler: datosAsistente },
  { metodo: "POST", partes: ["auth", "login"], handler: login },
  { metodo: "GET", partes: ["auth", "me"], handler: me },
  { metodo: "GET", partes: ["carta"], handler: getCarta },
  { metodo: "GET", partes: ["mesas"], handler: listarMesas },
  { metodo: "POST", partes: ["mesas"], handler: crearMesa },
  { metodo: "GET", partes: ["mesas", "demo"], handler: mesaDemo },
  { metodo: "GET", partes: ["mesas", "qr-todos"], handler: todosLosQR },
  { metodo: "GET", partes: ["mesas", ":token"], handler: getMesa },
  { metodo: "POST", partes: ["mesas", ":token", "sesion"], handler: abrirSesion },
  { metodo: "POST", partes: ["mesas", ":token", "liberar"], handler: liberarMesa },
  { metodo: "GET", partes: ["mesas", ":token", "qr"], handler: qrMesa },
  { metodo: "POST", partes: ["pedidos"], handler: crearPedido },
  { metodo: "GET", partes: ["pedidos", "pendientes"], handler: pedidosPendientes },
  { metodo: "GET", partes: ["pedidos", "cocina"], handler: pedidosCocina },
  { metodo: "GET", partes: ["pedidos", "mesa", ":token"], handler: pedidosDeMesa },
  { metodo: "GET", partes: ["pedidos", "historial", ":token"], handler: historialMesa },
  { metodo: "GET", partes: ["pedidos", ":id"], handler: getPedido },
  { metodo: "PATCH", partes: ["pedidos", ":id", "estado"], handler: cambiarEstado },
  { metodo: "DELETE", partes: ["pedidos", ":id"], handler: eliminarPedido },
  { metodo: "GET", partes: ["pagos", "metodos"], handler: metodosPago },
  { metodo: "POST", partes: ["pagos"], handler: pagar },
  { metodo: "GET", partes: ["pagos", "pedido", ":pedidoId"], handler: pagosPorPedido },
  { metodo: "GET", partes: ["cloudinary", "firmar"], handler: firmar },
  { metodo: "GET", partes: ["productos"], handler: listarProductos },
  { metodo: "POST", partes: ["productos"], handler: crearProducto },
  { metodo: "PATCH", partes: ["productos", ":id"], handler: actualizarProducto }
];
function segmentosDe(req) {
  const r = req;
  const valor = r.query?.path;
  if (Array.isArray(valor))
    return valor.map(String).filter(Boolean);
  if (typeof valor === "string")
    return valor.split("/").filter(Boolean);
  const url2 = new URL(req.url ?? "/", "http://localhost");
  return url2.pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
}
function responderError(res, error) {
  if (res.writableEnded)
    return;
  const mensaje = error instanceof Error ? error.message : String(error);
  const esRed = /fetch failed|ENOTFOUND|ETIMEDOUT|ConnectTimeout|ECONNRESET|database/i.test(mensaje);
  const status = esRed ? 503 : 500;
  console.error(`[api] respuesta ${status}:`, mensaje);
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(
    JSON.stringify({
      error: esRed ? "Base de datos no disponible temporalmente. Int\xE9ntalo de nuevo en unos segundos." : "Error interno del servidor"
    })
  );
}
async function handler(req, res) {
  try {
    const segmentos = segmentosDe(req);
    const metodo = req.method ?? "GET";
    for (const ruta of rutas) {
      if (ruta.metodo !== metodo || ruta.partes.length !== segmentos.length)
        continue;
      const params = {};
      let coincide = true;
      ruta.partes.forEach((parte, indice) => {
        if (parte.startsWith(":")) {
          params[parte.slice(1)] = segmentos[indice];
        } else if (parte !== segmentos[indice]) {
          coincide = false;
        }
      });
      if (coincide) {
        req.params = params;
        await ruta.handler(req, res);
        return;
      }
    }
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Ruta API no encontrada" }));
  } catch (error) {
    responderError(res, error);
  }
}
var fetchWeb = async (request) => {
  const url2 = new URL(request.url);
  const cuerpo = request.method === "GET" || request.method === "HEAD" ? void 0 : await request.arrayBuffer();
  const req = {
    method: request.method,
    url: `${url2.pathname}${url2.search}`,
    headers: Object.fromEntries(request.headers.entries()),
    ...cuerpo && cuerpo.byteLength ? { body: JSON.parse(Buffer.from(cuerpo).toString("utf8")) } : {}
  };
  let estado = 200;
  const cabeceras = new Headers();
  let contenido = "";
  let terminado;
  const respondido = new Promise((resolve) => {
    terminado = resolve;
  });
  const res = {
    set statusCode(valor) {
      estado = valor;
    },
    get statusCode() {
      return estado;
    },
    setHeader(nombre, valor) {
      cabeceras.set(nombre, Array.isArray(valor) ? valor.join(", ") : String(valor));
    },
    end(texto) {
      contenido = typeof texto === "string" ? texto : Buffer.from(texto ?? "").toString("utf8");
      terminado();
    },
    write(chunk) {
      contenido += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
      return true;
    }
  };
  try {
    await Promise.race([
      Promise.resolve(handler(req, res)),
      respondido
    ]);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Error interno" },
      { status: 500 }
    );
  }
  if (!cabeceras.has("content-type"))
    cabeceras.set("content-type", "application/json; charset=utf-8");
  return new Response(contenido || "{}", { status: estado, headers: cabeceras });
};
var api_handler_default = { fetch: fetchWeb };
export {
  config,
  api_handler_default as default,
  handler
};

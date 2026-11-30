import { randomBytes } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { eq } from 'drizzle-orm';
import QRCode from 'qrcode';
import { db } from '../db';
import { mesas, pedidos } from '../db/schema';
import { requiereAuth } from '../lib/auth';
import { header, json, leerBody, param, urlBase } from '../lib/http';

function urlPublica(req: IncomingMessage, token: string): string {
  return `${urlBase(req)}/mesa/${token}`;
}

async function buscar(token: string) {
  const [mesa] = await db.select().from(mesas).where(eq(mesas.token, token)).limit(1);
  return mesa;
}

export async function listarMesas(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);
  json(res, await db.select().from(mesas).orderBy(mesas.numero));
}

/** Devuelve todas las mesas con su QR en una sola llamada (ideal en serverless). */
export async function todosLosQR(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // Cualquier personal puede consultar el estado de las mesas (el mozo las atiende).
  const acceso = requiereAuth(req);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const filas = await db.select().from(mesas).orderBy(mesas.numero);
  // El admin puede forzar el dominio público (para imprimir QRs desde local).
  // Se lee del raw url porque Express y el adaptador Web manejan query distinto.
  const forzada =
    new URL(req.url ?? '/', 'http://localhost').searchParams.get('url')?.trim().replace(/\/+$/, '') ?? '';
  const base = /^https?:\/\//i.test(forzada) ? forzada : urlBase(req);

  const resultado = await Promise.all(
    filas.map(async (mesa) => {
      const url = `${base}/mesa/${mesa.token}`;
      const qr = await QRCode.toDataURL(url, { width: 320, margin: 1 });
      return {
        id: mesa.id,
        numero: mesa.numero,
        token: mesa.token,
        bloqueada: mesa.bloqueada,
        url,
        qr,
      };
    }),
  );

  json(res, resultado);
}

export async function crearMesa(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const cuerpo = await leerBody(req);
  const numero = String(cuerpo.numero ?? '').trim();
  if (!numero) return json(res, { error: 'El número de mesa es requerido' }, 400);

  const token = randomBytes(24).toString('hex');
  const [mesa] = await db.insert(mesas).values({ numero, token }).returning();
  const url = urlPublica(req, mesa.token);
  const qr = await QRCode.toDataURL(url, { width: 320, margin: 1 });
  json(res, { ...mesa, url, qr }, 201);
}

export async function mesaDemo(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const activas = await db.select().from(mesas).orderBy(mesas.numero);
  // Demo siempre elige una mesa libre; si todas están ocupadas, avisa.
  const mesa = activas.find((m) => m.activa && !m.bloqueada);
  if (!mesa) return json(res, { error: 'No hay mesas disponibles en este momento' }, 404);

  json(res, { numero: mesa.numero, token: mesa.token, url: urlPublica(req, mesa.token) });
}

export async function getMesa(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const mesa = await buscar(param(req, 'token'));
  if (!mesa || !mesa.activa) return json(res, { error: 'Mesa no encontrada' }, 404);

  // El comensal necesita comparar su sesión con la de la mesa (para renovarla
  // cuando el mozo libera). Solo se expone si ya tiene una sesión válida.
  const sesion = header(req, 'x-sesion-mesa').trim();
  json(res, {
    id: mesa.id,
    numero: mesa.numero,
    token: mesa.token,
    bloqueada: mesa.bloqueada,
    sesionToken: mesa.bloqueada && sesion === mesa.sesionToken ? mesa.sesionToken : null,
  });
}

export async function abrirSesion(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const mesa = await buscar(param(req, 'token'));
  if (!mesa || !mesa.activa) return json(res, { error: 'Mesa no encontrada' }, 404);

  const cuerpo = await leerBody(req);
  const recibido = String(cuerpo.sesionToken ?? '').trim();

  if (mesa.bloqueada) {
    if (recibido && recibido === mesa.sesionToken) {
      return json(res, { sesionToken: recibido, numero: mesa.numero });
    }
    return json(
      res,
      {
        error:
          'Esta mesa ya tiene un comensal activo. Si eres tú, vuelve a abrir el enlace desde tu celular original.',
        ocupada: true,
      },
      409,
    );
  }

  const sesionToken = randomBytes(24).toString('hex');
  await db
    .update(mesas)
    .set({ bloqueada: true, sesionToken, bloqueadaEn: new Date() })
    .where(eq(mesas.id, mesa.id));

  json(res, { sesionToken, numero: mesa.numero });
}

export async function liberarMesa(req: IncomingMessage, res: ServerResponse): Promise<void> {
  // El mozo libera la mesa al retirar al comensal; caja y admin también pueden.
  const acceso = requiereAuth(req, ['cajero', 'admin', 'mozo']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const mesa = await buscar(param(req, 'token'));
  if (!mesa) return json(res, { error: 'Mesa no encontrada' }, 404);

  // Al liberar, desvinculamos los pedidos de esa sesión: el comensal ya no los
  // ve (no hay sesión activa), pero cocina/admin conservan el historial.
  if (mesa.sesionToken) {
    await db
      .update(pedidos)
      .set({ sesionToken: null })
      .where(eq(pedidos.sesionToken, mesa.sesionToken));
  }

  await db
    .update(mesas)
    .set({ bloqueada: false, sesionToken: null, bloqueadaEn: null })
    .where(eq(mesas.id, mesa.id));

  json(res, { ok: true, numero: mesa.numero });
}

export async function qrMesa(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const acceso = requiereAuth(req, ['admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const mesa = await buscar(param(req, 'token'));
  if (!mesa) return json(res, { error: 'Mesa no encontrada' }, 404);

  const url = urlPublica(req, mesa.token);
  const qr = await QRCode.toDataURL(url, { width: 320, margin: 1 });
  json(res, { url, qr });
}

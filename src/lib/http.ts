import type { IncomingMessage, ServerResponse } from 'node:http';

export function json(res: ServerResponse, data: unknown, status = 200): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

export async function leerBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const previo = (req as IncomingMessage & { body?: unknown }).body;
  if (previo && typeof previo === 'object') return previo as Record<string, unknown>;

  const partes: Buffer[] = [];
  for await (const parte of req) partes.push(Buffer.from(parte));
  if (partes.length === 0) return {};

  try {
    return JSON.parse(Buffer.concat(partes).toString('utf8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

type ReqConParametros = IncomingMessage & {
  params?: Record<string, string>;
  query?: Record<string, string | string[] | undefined>;
};

export function param(req: IncomingMessage, nombre: string): string {
  const r = req as ReqConParametros;
  const valor = r.params?.[nombre] ?? r.query?.[nombre];
  return Array.isArray(valor) ? String(valor[0] ?? '') : String(valor ?? '');
}

export function header(req: IncomingMessage, nombre: string): string {
  const valor = req.headers[nombre.toLowerCase()];
  return Array.isArray(valor) ? String(valor[0] ?? '') : String(valor ?? '');
}

/**
 * Base pública para los QR. Si no está configurada, se deriva del propio
 * request (en Vercel llegan x-forwarded-proto y x-forwarded-host), así que
 * los QR siempre apuntan al dominio real del despliegue.
 */
export function urlBase(req: IncomingMessage): string {
  const configurada = process.env.PUBLIC_WEB_URL?.trim();
  if (configurada) return configurada.replace(/\/+$/, '');

  const proto = header(req, 'x-forwarded-proto').split(',')[0].trim() || 'http';
  const host =
    header(req, 'x-forwarded-host').split(',')[0].trim() ||
    header(req, 'host').split(',')[0].trim();

  return host ? `${proto}://${host}` : 'http://localhost:3000';
}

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
  if (valor !== undefined) {
    return Array.isArray(valor) ? String(valor[0] ?? '') : String(valor);
  }
  // En Vercel (adaptador Web) los query params solo están en req.url.
  try {
    return new URL(req.url ?? '/', 'http://localhost').searchParams.get(nombre) ?? '';
  } catch {
    return '';
  }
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
  // Nunca generar QRs apuntando a localhost: son inescaneables desde un celular.
  const esLocal =
    !configurada ||
    /localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(configurada) ||
    configurada.startsWith('http:');

  if (!esLocal) return configurada.replace(/\/+$/, '');

  const proto = header(req, 'x-forwarded-proto').split(',')[0].trim() || 'http';
  const host =
    header(req, 'x-forwarded-host').split(',')[0].trim() ||
    header(req, 'host').split(',')[0].trim();

  // En Vercel host es el dominio real (resto-bar-38sw.vercel.app).
  // Solo en desarrollo local sin dominio se cae a localhost.
  return host && !/localhost|127\.0\.0\.1/i.test(host) ? `${proto}://${host}` : 'http://localhost:3000';
}

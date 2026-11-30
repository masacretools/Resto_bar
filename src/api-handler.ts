import type { IncomingMessage, ServerResponse } from 'node:http';
import { datosAsistente } from './handlers/asistente';
import { login, me } from './handlers/auth';
import { firmar } from './handlers/cloudinary';
import { getCarta } from './handlers/carta';
import { health } from './handlers/health';
import {
  abrirSesion,
  crearMesa,
  getMesa,
  liberarMesa,
  listarMesas,
  mesaDemo,
  qrMesa,
  todosLosQR,
} from './handlers/mesas';
import { metodosPago, pagar, pagosPorPedido } from './handlers/pagos';
import {
  cambiarEstado,
  crearPedido,
  eliminarPedido,
  getPedido,
  historialMesa,
  pedidosCocina,
  pedidosDeMesa,
  pedidosPendientes,
} from './handlers/pedidos';
import { actualizarProducto, crearProducto, listarProductos } from './handlers/productos';

type Handler = (req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
type Ruta = { metodo: string; partes: string[]; handler: Handler };

export const config = { runtime: 'nodejs', maxDuration: 10 };

// Las rutas literales van antes que las dinámicas para evitar conflictos.
const rutas: Ruta[] = [
  { metodo: 'GET', partes: ['health'], handler: health },
  { metodo: 'GET', partes: ['asistente', 'datos'], handler: datosAsistente },
  { metodo: 'POST', partes: ['auth', 'login'], handler: login },
  { metodo: 'GET', partes: ['auth', 'me'], handler: me },
  { metodo: 'GET', partes: ['carta'], handler: getCarta },

  { metodo: 'GET', partes: ['mesas'], handler: listarMesas },
  { metodo: 'POST', partes: ['mesas'], handler: crearMesa },
  { metodo: 'GET', partes: ['mesas', 'demo'], handler: mesaDemo },
  { metodo: 'GET', partes: ['mesas', 'qr-todos'], handler: todosLosQR },
  { metodo: 'GET', partes: ['mesas', ':token'], handler: getMesa },
  { metodo: 'POST', partes: ['mesas', ':token', 'sesion'], handler: abrirSesion },
  { metodo: 'POST', partes: ['mesas', ':token', 'liberar'], handler: liberarMesa },
  { metodo: 'GET', partes: ['mesas', ':token', 'qr'], handler: qrMesa },

  { metodo: 'POST', partes: ['pedidos'], handler: crearPedido },
  { metodo: 'GET', partes: ['pedidos', 'pendientes'], handler: pedidosPendientes },
  { metodo: 'GET', partes: ['pedidos', 'cocina'], handler: pedidosCocina },
  { metodo: 'GET', partes: ['pedidos', 'mesa', ':token'], handler: pedidosDeMesa },
  { metodo: 'GET', partes: ['pedidos', 'historial', ':token'], handler: historialMesa },
  { metodo: 'GET', partes: ['pedidos', ':id'], handler: getPedido },
  { metodo: 'PATCH', partes: ['pedidos', ':id', 'estado'], handler: cambiarEstado },
  { metodo: 'DELETE', partes: ['pedidos', ':id'], handler: eliminarPedido },

  { metodo: 'GET', partes: ['pagos', 'metodos'], handler: metodosPago },
  { metodo: 'POST', partes: ['pagos'], handler: pagar },
  { metodo: 'GET', partes: ['pagos', 'pedido', ':pedidoId'], handler: pagosPorPedido },

  { metodo: 'GET', partes: ['cloudinary', 'firmar'], handler: firmar },

  { metodo: 'GET', partes: ['productos'], handler: listarProductos },
  { metodo: 'POST', partes: ['productos'], handler: crearProducto },
  { metodo: 'PATCH', partes: ['productos', ':id'], handler: actualizarProducto },
];

type ReqConExtra = IncomingMessage & {
  query?: Record<string, string | string[] | undefined>;
  params?: Record<string, string>;
  body?: unknown;
};

function segmentosDe(req: IncomingMessage): string[] {
  const r = req as ReqConExtra;
  const valor = r.query?.path;
  if (Array.isArray(valor)) return valor.map(String).filter(Boolean);
  if (typeof valor === 'string') return valor.split('/').filter(Boolean);

  const url = new URL(req.url ?? '/', 'http://localhost');
  return url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
}

function responderError(res: ServerResponse, error: unknown): void {
  if (res.writableEnded) return;
  const mensaje = error instanceof Error ? error.message : String(error);
  const esRed = /fetch failed|ENOTFOUND|ETIMEDOUT|ConnectTimeout|ECONNRESET|database/i.test(mensaje);
  const status = esRed ? 503 : 500;
  console.error(`[api] respuesta ${status}:`, mensaje);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      error: esRed
        ? 'Base de datos no disponible temporalmente. Inténtalo de nuevo en unos segundos.'
        : 'Error interno del servidor',
    }),
  );
}

/** Handler Node compartido: lo usa Express en local y el adaptador en Vercel. */
export async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const segmentos = segmentosDe(req);
    const metodo = req.method ?? 'GET';

    for (const ruta of rutas) {
      if (ruta.metodo !== metodo || ruta.partes.length !== segmentos.length) continue;

      const params: Record<string, string> = {};
      let coincide = true;

      ruta.partes.forEach((parte, indice) => {
        if (parte.startsWith(':')) {
          params[parte.slice(1)] = segmentos[indice];
        } else if (parte !== segmentos[indice]) {
          coincide = false;
        }
      });

      if (coincide) {
        (req as ReqConExtra).params = params;
        await ruta.handler(req, res);
        return;
      }
    }

    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Ruta API no encontrada' }));
  } catch (error) {
    // Un fallo de red con NeonDB no debe tumbar el proceso (ni el polling).
    responderError(res, error);
  }
}

/**
 * Adaptador Web Standard exigido por Vercel Functions (Node 26+):
 * `export default { fetch(request: Request) }`.
 * Convierte Request -> IncomingMessage y ServerResponse -> Response sin
 * depender de Express en producción.
 */
const fetchWeb = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const cuerpo = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer();

  const req = {
    method: request.method,
    url: `${url.pathname}${url.search}`,
    headers: Object.fromEntries(request.headers.entries()),
    ...(cuerpo && cuerpo.byteLength ? { body: JSON.parse(Buffer.from(cuerpo).toString('utf8')) } : {}),
  } as unknown as IncomingMessage;

  let estado = 200;
  const cabeceras = new Headers();
  let contenido = '';
  let terminado: (value: void | PromiseLike<void>) => void;
  const respondido = new Promise<void>((resolve) => { terminado = resolve; });

  const res = {
    set statusCode(valor: number) { estado = valor; },
    get statusCode() { return estado; },
    setHeader(nombre: string, valor: string | string[]) {
      cabeceras.set(nombre, Array.isArray(valor) ? valor.join(', ') : String(valor));
    },
    end(texto?: string | Uint8Array) {
      contenido = typeof texto === 'string' ? texto : Buffer.from(texto ?? '').toString('utf8');
      terminado();
    },
    write(chunk: string | Uint8Array) {
      contenido += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
      return true;
    },
  } as unknown as ServerResponse;

  try {
    await Promise.race([
      Promise.resolve(handler(req, res)),
      respondido,
    ]);
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Error interno' },
      { status: 500 },
    );
  }

  if (!cabeceras.has('content-type')) cabeceras.set('content-type', 'application/json; charset=utf-8');
  return new Response(contenido || '{}', { status: estado, headers: cabeceras });
};

export default { fetch: fetchWeb };

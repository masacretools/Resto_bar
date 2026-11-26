import type { IncomingMessage, ServerResponse } from 'node:http';
import { login, me } from '../src/handlers/auth';
import { firmar } from '../src/handlers/cloudinary';
import { getCarta } from '../src/handlers/carta';
import { health } from '../src/handlers/health';
import {
  abrirSesion,
  crearMesa,
  getMesa,
  liberarMesa,
  listarMesas,
  mesaDemo,
  qrMesa,
  todosLosQR,
} from '../src/handlers/mesas';
import { pagar, pagosPorPedido } from '../src/handlers/pagos';
import {
  cambiarEstado,
  crearPedido,
  getPedido,
  pedidosCocina,
  pedidosDeMesa,
  pedidosPendientes,
} from '../src/handlers/pedidos';
import { actualizarProducto, crearProducto, listarProductos } from '../src/handlers/productos';
import { json } from '../src/lib/http';

type Handler = (req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
type Ruta = { metodo: string; partes: string[]; handler: Handler };

// Las rutas literales van antes que las dinámicas para evitar conflictos.
const rutas: Ruta[] = [
  { metodo: 'GET', partes: ['health'], handler: health },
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
  { metodo: 'GET', partes: ['pedidos', ':id'], handler: getPedido },
  { metodo: 'PATCH', partes: ['pedidos', ':id', 'estado'], handler: cambiarEstado },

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
};

function segmentosDe(req: IncomingMessage): string[] {
  const r = req as ReqConExtra;
  const valor = r.query?.path;
  if (Array.isArray(valor)) return valor.map(String).filter(Boolean);
  if (typeof valor === 'string') return valor.split('/').filter(Boolean);

  const url = new URL(req.url ?? '/', 'http://localhost');
  return url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
}

export default function handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> {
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
      return ruta.handler(req, res);
    }
  }

  json(res, { error: 'Ruta API no encontrada' }, 404);
}

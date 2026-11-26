import type { IncomingMessage, ServerResponse } from 'node:http';
import { crearProducto, listarProductos } from '../../src/handlers/productos';

export default function handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> {
  if (req.method === 'GET') return listarProductos(req, res);
  if (req.method === 'POST') return crearProducto(req, res);

  res.statusCode = 405;
  res.setHeader('Allow', 'GET, POST');
  res.end(JSON.stringify({ error: 'Método no permitido' }));
}

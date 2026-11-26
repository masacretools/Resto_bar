import type { IncomingMessage, ServerResponse } from 'node:http';
import { actualizarProducto } from '../../src/handlers/productos';

export default function handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> {
  if (req.method === 'PATCH') return actualizarProducto(req, res);

  res.statusCode = 405;
  res.setHeader('Allow', 'PATCH');
  res.end(JSON.stringify({ error: 'Método no permitido' }));
}

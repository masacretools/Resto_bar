import type { IncomingMessage, ServerResponse } from 'node:http';
import { crearPedido } from '../../src/handlers/pedidos';

export default function handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> {
  if (req.method === 'POST') return crearPedido(req, res);

  res.statusCode = 405;
  res.setHeader('Allow', 'POST');
  res.end(JSON.stringify({ error: 'Método no permitido' }));
}

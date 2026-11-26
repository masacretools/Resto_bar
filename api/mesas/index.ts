import type { IncomingMessage, ServerResponse } from 'node:http';
import { crearMesa, listarMesas } from '../../src/handlers/mesas';

export default function handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> {
  if (req.method === 'POST') return crearMesa(req, res);
  if (req.method === 'GET') return listarMesas(req, res);

  res.statusCode = 405;
  res.setHeader('Allow', 'GET, POST');
  res.end(JSON.stringify({ error: 'Método no permitido' }));
}

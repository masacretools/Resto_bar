import type { IncomingMessage, ServerResponse } from 'node:http';
import { pagar } from '../../src/handlers/pagos';

export default function handler(req: IncomingMessage, res: ServerResponse): void | Promise<void> {
  if (req.method === 'POST') return pagar(req, res);

  res.statusCode = 405;
  res.setHeader('Allow', 'POST');
  res.end(JSON.stringify({ error: 'Método no permitido' }));
}

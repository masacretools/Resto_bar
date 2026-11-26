import { createHash } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { requiereAuth } from '../../src/lib/auth';
import { json } from '../../src/lib/http';

export default function handler(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Allow', 'GET');
    res.end(JSON.stringify({ error: 'Método no permitido' }));
    return;
  }

  const acceso = requiereAuth(req, ['admin']);
  if (!acceso.ok) return json(res, { error: acceso.error }, acceso.status);

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return json(res, { error: 'Cloudinary no está configurado en las variables de entorno' }, 503);
  }

  const folder = process.env.CLOUDINARY_FOLDER ?? 'restaurante';
  const timestamp = Math.floor(Date.now() / 1000);
  // Cloudinary exige los parámetros en orden alfabético antes del secret.
  const firma = createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`)
    .digest('hex');

  json(res, { cloudName, apiKey, timestamp, folder, signature: firma });
}

import type { IncomingMessage, ServerResponse } from 'node:http';
import { json } from '../lib/http';

/** Endpoint público de diagnóstico: no expone secretos, solo si están configurados. */
export function health(_req: IncomingMessage, res: ServerResponse): void {
  json(res, {
    ok: true,
    servicio: 'resto-bar-api',
    database: Boolean(process.env.DATABASE_URL),
    jwt: Boolean(process.env.JWT_SECRET),
    publicUrl: Boolean(process.env.PUBLIC_WEB_URL),
    cloudinary: Boolean(process.env.CLOUDINARY_CLOUD_NAME),
  });
}

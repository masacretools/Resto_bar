import type { NextFunction, Request, Response } from 'express';
import { handler as apiHandler } from '../src/api-handler';

/** En local, toda petición /api/... pasa por la misma función que se despliega en Vercel. */
export function apiRouter(req: Request, res: Response, next: NextFunction): void | Promise<void> {
  if (!req.path.startsWith('/api')) return next();
  // Express expone la query en req.query y Vite puede reescribir req.url;
  // el handler la necesita completa para leer parámetros como ?url=.
  (req as typeof req & { url: string }).url = req.originalUrl;
  return apiHandler(req, res);
}

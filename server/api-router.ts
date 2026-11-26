import type { NextFunction, Request, Response } from 'express';
import { handler as apiHandler } from '../api/[...path]';

/** En local, toda petición /api/... pasa por la misma función que se despliega en Vercel. */
export function apiRouter(req: Request, res: Response, next: NextFunction): void | Promise<void> {
  if (!req.path.startsWith('/api')) return next();
  return apiHandler(req, res);
}

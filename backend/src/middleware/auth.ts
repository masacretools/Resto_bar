import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { Rol } from '../types.js';

export interface AuthPayload {
  sub: number;
  nombre: string;
  rol: Rol;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('Falta JWT_SECRET en el archivo .env del backend');
  return value;
}

export function signToken(user: { id: number; nombre: string; rol: Rol }): string {
  return jwt.sign({ sub: user.id, nombre: user.nombre, rol: user.rol }, secret(), {
    expiresIn: '12h',
  });
}

export function auth(roles?: Rol[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    try {
      const payload = jwt.verify(header.slice(7), secret()) as unknown as AuthPayload;
      if (roles && !roles.includes(payload.rol)) {
        res.status(403).json({ error: 'Sin permisos para esta acción' });
        return;
      }
      req.user = payload;
      next();
    } catch {
      res.status(401).json({ error: 'Token inválido o expirado' });
    }
  };
}

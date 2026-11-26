import type { IncomingMessage } from 'node:http';
import jwt from 'jsonwebtoken';
import { header } from './http';
import type { Rol } from './types';

export interface AuthPayload {
  sub: number;
  nombre: string;
  rol: Rol;
}

export type AuthResult =
  | { ok: true; usuario: AuthPayload }
  | { ok: false; status: number; error: string };

function secret(): string {
  const valor = process.env.JWT_SECRET;
  if (!valor) throw new Error('Falta JWT_SECRET en las variables de entorno');
  return valor;
}

export function signToken(user: { id: number; nombre: string; rol: Rol }): string {
  return jwt.sign({ sub: user.id, nombre: user.nombre, rol: user.rol }, secret(), {
    expiresIn: '12h',
  });
}

export function verificarToken(token: string): AuthPayload | null {
  try {
    return jwt.verify(token, secret()) as unknown as AuthPayload;
  } catch {
    return null;
  }
}

export function requiereAuth(req: IncomingMessage, roles?: Rol[]): AuthResult {
  const cabecera = header(req, 'authorization');
  if (!cabecera.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'No autenticado' };
  }
  const usuario = verificarToken(cabecera.slice(7));
  if (!usuario) {
    return { ok: false, status: 401, error: 'Token inválido o expirado' };
  }
  if (roles && !roles.includes(usuario.rol)) {
    return { ok: false, status: 403, error: 'Sin permisos para esta acción' };
  }
  return { ok: true, usuario };
}

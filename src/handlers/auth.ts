import type { IncomingMessage, ServerResponse } from 'node:http';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { usuarios } from '../db/schema';
import { requiereAuth, signToken } from '../lib/auth';
import { json, leerBody } from '../lib/http';

const esquemaLogin = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function login(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const parsed = esquemaLogin.safeParse(await leerBody(req));
  if (!parsed.success) {
    json(res, { error: 'Correo o contraseña inválidos' }, 400);
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const [user] = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);

  if (!user || !user.activo || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    json(res, { error: 'Credenciales incorrectas' }, 401);
    return;
  }

  json(res, {
    token: signToken(user),
    usuario: { id: user.id, nombre: user.nombre, rol: user.rol },
  });
}

export function me(req: IncomingMessage, res: ServerResponse): void {
  const acceso = requiereAuth(req);
  if (!acceso.ok) {
    json(res, { error: acceso.error }, acceso.status);
    return;
  }
  json(res, { usuario: acceso.usuario });
}

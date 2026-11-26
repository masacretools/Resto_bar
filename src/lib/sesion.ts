import { eq } from 'drizzle-orm';
import type { IncomingMessage } from 'node:http';
import { db } from '../db';
import { mesas } from '../db/schema';
import { header } from './http';

type Mesa = typeof mesas.$inferSelect;

export type SesionResult =
  | { ok: true; mesa: Mesa }
  | { ok: false; status: number; error: string };

export async function validarSesionMesa(
  req: IncomingMessage,
  tokenMesa: string,
): Promise<SesionResult> {
  const [mesa] = await db.select().from(mesas).where(eq(mesas.token, tokenMesa)).limit(1);

  if (!mesa || !mesa.activa) {
    return { ok: false, status: 404, error: 'Mesa no encontrada' };
  }

  const sesion = header(req, 'x-sesion-mesa').trim();
  if (mesa.bloqueada && (!sesion || sesion !== mesa.sesionToken)) {
    return { ok: false, status: 409, error: 'Mesa ocupada por otro comensal' };
  }

  return { ok: true, mesa };
}

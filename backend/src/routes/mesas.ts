import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { Router } from 'express';
import QRCode from 'qrcode';
import { db } from '../db/index.js';
import { mesas } from '../db/schema.js';
import { auth } from '../middleware/auth.js';

const router = Router();

function urlPublica(token: string): string {
  const base = process.env.PUBLIC_WEB_URL ?? 'http://localhost:3000';
  return `${base}/mesa/${token}`;
}

async function buscarMesa(token: string) {
  const [mesa] = await db.select().from(mesas).where(eq(mesas.token, token)).limit(1);
  return mesa;
}

router.get('/', auth(['admin']), async (_req, res) => {
  const rows = await db.select().from(mesas).orderBy(mesas.numero);
  res.json(rows);
});

/** Mesa de ejemplo para probar la carta desde la portada (público). */
router.get('/demo', async (_req, res) => {
  const activas = await db.select().from(mesas).orderBy(mesas.numero);
  const mesa = activas.find((m) => m.activa && !m.bloqueada) ?? activas.find((m) => m.activa);
  if (!mesa) {
    res.status(404).json({ error: 'No hay mesas disponibles' });
    return;
  }
  res.json({ numero: mesa.numero, token: mesa.token, url: urlPublica(mesa.token) });
});

/** Datos de la mesa desde el QR (público). */
router.get('/:token', async (req, res) => {
  const mesa = await buscarMesa(req.params.token);
  if (!mesa || !mesa.activa) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }
  res.json({
    id: mesa.id,
    numero: mesa.numero,
    token: mesa.token,
    bloqueada: mesa.bloqueada,
  });
});

/**
 * El primer escaneo "toma" la mesa y recibe un token de sesión.
 * Ese token se guarda solo en el navegador del comensal. Si otra persona
 * escanea el mismo QR sin el token, recibe 409 (mesa ocupada).
 */
router.post('/:token/sesion', async (req, res) => {
  const mesa = await buscarMesa(req.params.token);
  if (!mesa || !mesa.activa) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }

  const tokenRecibido = String(req.body?.sesionToken ?? '').trim();

  if (mesa.bloqueada) {
    if (tokenRecibido && tokenRecibido === mesa.sesionToken) {
      res.json({ sesionToken: tokenRecibido, numero: mesa.numero });
      return;
    }
    res.status(409).json({
      error: 'Esta mesa ya tiene un comensal activo. Si eres tú, vuelve a abrir el enlace desde tu celular original.',
      ocupada: true,
    });
    return;
  }

  const sesionToken = randomBytes(24).toString('hex');
  await db
    .update(mesas)
    .set({ bloqueada: true, sesionToken, bloqueadaEn: new Date() })
    .where(eq(mesas.id, mesa.id));

  res.json({ sesionToken, numero: mesa.numero });
});

/** El admin/liberador puede desbloquear una mesa (fin del servicio o error). */
router.post('/:token/liberar', auth(['admin', 'cajero']), async (req, res) => {
  const mesa = await buscarMesa(req.params.token);
  if (!mesa) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }
  await db
    .update(mesas)
    .set({ bloqueada: false, sesionToken: null, bloqueadaEn: null })
    .where(eq(mesas.id, mesa.id));
  res.json({ ok: true, numero: mesa.numero });
});

router.post('/', auth(['admin']), async (req, res) => {
  const numero = String(req.body?.numero ?? '').trim();
  if (!numero) {
    res.status(400).json({ error: 'El número de mesa es requerido' });
    return;
  }

  const token = randomBytes(24).toString('hex');
  const [mesa] = await db.insert(mesas).values({ numero, token }).returning();
  const url = urlPublica(mesa.token);
  const qr = await QRCode.toDataURL(url, { width: 320, margin: 1 });

  res.status(201).json({ ...mesa, url, qr });
});

router.get('/:token/qr', auth(['admin']), async (req, res) => {
  const mesa = await buscarMesa(req.params.token);
  if (!mesa) {
    res.status(404).json({ error: 'Mesa no encontrada' });
    return;
  }
  const url = urlPublica(mesa.token);
  const qr = await QRCode.toDataURL(url, { width: 320, margin: 1 });
  res.json({ url, qr });
});

export default router;

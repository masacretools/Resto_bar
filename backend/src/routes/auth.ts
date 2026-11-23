import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/index.js';
import { usuarios } from '../db/schema.js';
import { auth, signToken } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Correo o contraseña inválidos' });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const [user] = await db.select().from(usuarios).where(eq(usuarios.email, email)).limit(1);

  if (!user || !user.activo || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    res.status(401).json({ error: 'Credenciales incorrectas' });
    return;
  }

  const token = signToken(user);
  res.json({
    token,
    usuario: { id: user.id, nombre: user.nombre, rol: user.rol },
  });
});

router.get('/me', auth(), (req, res) => {
  res.json({ usuario: req.user });
});

export default router;

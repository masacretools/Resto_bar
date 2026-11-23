import 'dotenv/config';
import http from 'node:http';
import cors from 'cors';
import express from 'express';
import authRoutes from './routes/auth.js';
import cartaRoutes from './routes/carta.js';
import mesaRoutes from './routes/mesas.js';
import pagoRoutes from './routes/pagos.js';
import pedidoRoutes from './routes/pedidos.js';
import { initSocket } from './socket/index.js';

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN?.split(',') ?? '*',
    credentials: true,
  }),
);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true, servicio: 'restaurante-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/carta', cartaRoutes);
app.use('/api/mesas', mesaRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/pagos', pagoRoutes);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.log(`🚀 API escuchando en http://localhost:${PORT}`);
});

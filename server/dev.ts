import 'dotenv/config';
import http from 'node:http';
import net from 'node:net';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { apiRouter } from './api-router';

function puertoDisponible(preferido: number): Promise<number> {
  return new Promise((resolve, reject) => {
    const servidor = net.createServer();
    servidor.once('error', () => resolve(puertoDisponible(preferido + 1)));
    servidor.once('listening', () => {
      servidor.close(() => resolve(preferido));
    });
    servidor.listen(preferido);

    // Evita recursión infinita si todos los puertos están ocupados.
    if (preferido > 3010) reject(new Error('No hay puertos libres entre 3000 y 3010'));
  });
}

async function main(): Promise<void> {
  const app = express();
  const preferido = Number(process.env.PORT ?? 3000);
  const puerto = await puertoDisponible(preferido);

  app.use(express.json());
  app.use(apiRouter);

  // Vite en modo middleware: HMR y React en el mismo puerto que la API.
  // Compartir el servidor HTTP evita un WebSocket suelto en :24678; si hay
  // varias instancias de dev, cada una tendría su propio token y el navegador
  // entraría en un bucle de recargas (pantalla en blanco intermitente).
  const servidor = http.createServer(app);
  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: { server: servidor } },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  servidor.listen(puerto, () => {
    console.log(`🚀 Vite + API en http://localhost:${puerto}`);
    if (puerto !== preferido) {
      console.log(`⚠ El puerto ${preferido} estaba ocupado, se usó el ${puerto}.`);
    }
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

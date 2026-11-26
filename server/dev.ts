import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { apiRouter } from './api-router';

async function main(): Promise<void> {
  const app = express();
  const puerto = Number(process.env.PORT ?? 3000);

  app.use(express.json());
  app.use('/api', apiRouter);

  // Vite en modo middleware: HMR y React en el mismo puerto que la API.
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  app.listen(puerto, () => {
    console.log(`🚀 Vite + API en http://localhost:${puerto}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

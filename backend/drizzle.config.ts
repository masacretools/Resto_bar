import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { defineConfig } from 'drizzle-kit';

// Carga explícitamente backend/.env usando el directorio desde el que se ejecuta el comando.
loadEnv({ path: resolve(process.cwd(), '.env') });

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error(
    'No se encontró DATABASE_URL. Crea el archivo backend/.env con tu connection string de NeonDB.',
  );
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url },
});

import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import { resolve } from 'node:path';
import { defineConfig } from 'drizzle-kit';

loadEnv({ path: resolve(process.cwd(), '.env') });

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Falta DATABASE_URL en el archivo .env');

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url },
});

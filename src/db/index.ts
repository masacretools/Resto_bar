import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('Falta DATABASE_URL. Configúrala en .env (local) o en Vercel (producción).');
}

const sql = neon(url);

export const db = drizzle(sql, { schema });

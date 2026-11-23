import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema.js';

const url = process.env.DATABASE_URL;

if (!url) {
  throw new Error('Falta DATABASE_URL en el archivo .env del backend');
}

const sql = neon(url);

export const db = drizzle(sql, { schema });

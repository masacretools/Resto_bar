import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Falta DATABASE_URL en el archivo .env');

const sql = neon(url);

/**
 * Migraciones incrementales idempotentes. Se pueden ejecutar las veces que quieras:
 * ADD COLUMN IF NOT EXISTS no duplica nada.
 */
const pasos = [
  'ALTER TABLE "productos" ADD COLUMN IF NOT EXISTS "ingredientes" text',
  'ALTER TABLE "mesas" ADD COLUMN IF NOT EXISTS "bloqueada" boolean DEFAULT false NOT NULL',
  'ALTER TABLE "mesas" ADD COLUMN IF NOT EXISTS "sesion_token" varchar(64)',
  'ALTER TABLE "mesas" ADD COLUMN IF NOT EXISTS "bloqueada_en" timestamp with time zone',
];

for (const paso of pasos) {
  await sql(paso);
  console.log('✓', paso);
}

console.log('✅ Migraciones aplicadas.');

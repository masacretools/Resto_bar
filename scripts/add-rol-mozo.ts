import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

/** Agrega el rol 'mozo' al enum `rol` si aún no existe (idempotente). */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL');

  const sql = neon(url);
  await sql(`ALTER TYPE rol ADD VALUE IF NOT EXISTS 'mozo'`);
  console.log('✓ Rol "mozo" disponible en el enum rol');
}

main().catch((error) => {
  console.error('❌ No se pudo agregar el rol mozo:', error);
  process.exit(1);
});

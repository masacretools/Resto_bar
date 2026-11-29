import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

/** Agrega pedidos.sesion_token si no existe (idempotente). */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL');
  const sql = neon(url);
  await sql(`ALTER TABLE pedidos ADD COLUMN IF NOT EXISTS sesion_token varchar(64)`);
  console.log('✓ pedidos.sesion_token listo');
}
main().catch((e) => {
  console.error('❌', e);
  process.exit(1);
});

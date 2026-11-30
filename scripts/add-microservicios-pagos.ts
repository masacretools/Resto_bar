import 'dotenv/config';
import { neon } from '@neondatabase/serverless';

/** Agrega el método yape y los campos de transacción a pagos (idempotente). */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL');
  const sql = neon(url);

  await sql(`ALTER TYPE metodo_pago ADD VALUE IF NOT EXISTS 'yape'`);
  await sql(`ALTER TYPE metodo_pago ADD VALUE IF NOT EXISTS 'plin'`);
  await sql(`ALTER TABLE pagos ADD COLUMN IF NOT EXISTS transaccion_id varchar(80)`);
  await sql(`ALTER TABLE pagos ADD COLUMN IF NOT EXISTS detalle text`);

  console.log('✓ Métodos de pago listos (yape, plin, transacciones)');
}
main().catch((e) => {
  console.error('❌', e);
  process.exit(1);
});

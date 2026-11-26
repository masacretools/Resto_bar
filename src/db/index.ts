import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const url = process.env.DATABASE_URL;

if (!url) {
  // En Vercel este error aparece como 500 opaco. Hazlo explícito en los logs.
  throw new Error(
    'Falta DATABASE_URL. Configúrala en Project Settings → Environment Variables de Vercel ' +
      '(y aplica Production/Preview/Development) y vuelve a desplegar.',
  );
}

const sql = neon(url);

export const db = drizzle(sql, { schema });

/**
 * Empaqueta api/[...path].ts y todo su código de src/ en un único archivo .mjs.
 * Vercel solo sube lo que hay dentro de api/ cuando outputDirectory es dist/,
 * así que los imports relativos a ../src/... no existen en /var/task.
 * Con este bundle la función es autocontenida y NODE26 puede cargarla.
 */
import { build } from 'esbuild';

await build({
  entryPoints: ['src/api-handler.ts'],
  outfile: 'api/handler.bundle.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: false,
  minify: false,
  logLevel: 'info',
  // Los paquetes nativos se resuelven en el runtime de Vercel; se marcan como
  // externos para no meter binarios de Windows en el bundle de Linux.
  external: [
    '@neondatabase/serverless',
    'drizzle-orm',
    'drizzle-orm/*',
    'jsonwebtoken',
    'bcryptjs',
    'zod',
    'qrcode',
  ],
});

console.log('✓ api/handler.bundle.mjs generado');

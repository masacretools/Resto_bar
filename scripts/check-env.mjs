const requeridas = ['DATABASE_URL', 'JWT_SECRET', 'PUBLIC_WEB_URL'];

if (process.env.VERCEL === '1') {
  const faltan = requeridas.filter((nombre) => !process.env[nombre]);
  if (faltan.length > 0) {
    console.error(`Faltan variables de entorno en Vercel: ${faltan.join(', ')}`);
    process.exit(1);
  }
}

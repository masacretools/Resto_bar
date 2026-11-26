const obligatorias = ['DATABASE_URL', 'JWT_SECRET'];

if (process.env.VERCEL === '1') {
  const faltan = obligatorias.filter((nombre) => !process.env[nombre]);
  if (faltan.length > 0) {
    console.error(`Faltan variables de entorno en Vercel: ${faltan.join(', ')}`);
    process.exit(1);
  }
  if (!process.env.PUBLIC_WEB_URL) {
    console.log('ℹ PUBLIC_WEB_URL no configurado: los QR usarán el dominio de la petición.');
  }
}

// Cloudinary es opcional: avisa si está a medias, pero no rompe el build.
const cloudinary = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
  'VITE_CLOUDINARY_CLOUD_NAME',
];
const configuradas = cloudinary.filter((nombre) => Boolean(process.env[nombre]));

if (configuradas.length === 0) {
  console.log('ℹ Cloudinary no configurado: se mostrarán platos sin foto.');
} else if (configuradas.length < cloudinary.length) {
  console.warn(`⚠ Cloudinary incompleto. Faltan: ${cloudinary.filter((n) => !process.env[n]).join(', ')}`);
}

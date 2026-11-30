# Despliegue en Vercel (Vite + React)

Es **un solo proyecto**: Vite genera el frontend en `dist/` y Vercel despliega las funciones de `/api` como serverless functions. No hay Railway ni Express en producción.

```
Vercel
├── dist/          → frontend Vite + React
└── api/**/*.ts    → funciones serverless (Express solo existe en local)
              └──▶ NeonDB
```

## 1. Variables de entorno en Vercel

**Project Settings → Environment Variables** (Production, Preview y Development):

| Variable | Valor |
|---|---|
| `DATABASE_URL` | `postgresql://...?sslmode=require` |
| `JWT_SECRET` | texto largo y aleatorio |
| `PUBLIC_WEB_URL` | `https://tu-app.vercel.app` (recomendado) |

`PUBLIC_WEB_URL` es opcional: si no la pones, los QR derivan automáticamente el dominio de la petición (`x-forwarded-host`), así que también funcionan en Vercel.

No hace falta `NEXT_PUBLIC_API_URL`: el cliente llama a `/api/...` en el mismo dominio.

`scripts/check-env.mjs` falla el build si falta alguna de las tres obligatorias cuando `VERCEL=1`.

### Cloudinary (opcional, para fotos de platos)

En tu cuenta de Cloudinary → **Dashboard** copia el *Cloud name*, *API Key* y *API Secret* y agrégalos a Vercel:

| Variable | Valor | Visible en navegador |
|---|---|---|
| `CLOUDINARY_CLOUD_NAME` | `tu-cloud-name` | No |
| `CLOUDINARY_API_KEY` | `123456789...` | No |
| `CLOUDINARY_API_SECRET` | `tu-secret` | No |
| `CLOUDINARY_FOLDER` | `restaurante` | No |
| `VITE_CLOUDINARY_CLOUD_NAME` | `tu-cloud-name` | **Sí** (Vite solo expone `VITE_*`) |

> El *API Secret* **nunca** debe llevar el prefijo `VITE_`. Solo se usa en `api/cloudinary/firmar.ts` para firmar las subidas.

Las variables de Cloudinary son opcionales: si no las pones, los platos se muestran sin foto y el build igual termina bien. Para subir imágenes ve a `/admin/productos` (rol admin).

## 2. Configuración del proyecto

- **Framework**: Vite (detectado por `vercel.json`).
- **Root Directory**: la raíz del repo.
- **Build Command**: `npm run build` → `node scripts/check-env.mjs && vite build`.
- **Output Directory**: `dist`.
- Vercel detecta `api/handler.bundle.mjs` como **una sola función serverless** que enruta las 22 rutas.
  Esto es clave: el plan Hobby permite máximo **12 funciones**; con un archivo por ruta eran 20 y el deploy fallaba.
- `src/api-handler.ts` exporta `default { fetch(request) }` (API Reference de Vercel para frameworks sin
  preset propio, Node 26+). Los handlers siguen con firma Node y se adaptan ahí mismo. Así el mismo
  código sirve en Express (local) y en Vercel (producción).
- **El bundle es obligatorio:** con `outputDirectory: dist`, Vercel solo sube lo que está dentro de `api/`.
  Si el handler importa `../src/...`, en producción da `ERR_MODULE_NOT_FOUND: /var/task/src/handlers/...`.
  `npm run build` genera `api/handler.bundle.mjs` con `scripts/bundle-api.mjs` (esbuild), incluyendo todo `src/`;
  las dependencias de `package.json` quedan externas y Vercel las instala en el runtime.
- **Si `/api/*` da 500:** casi siempre es `DATABASE_URL` o `JWT_SECRET` ausentes en las Variables de
  Entorno del proyecto de Vercel. Añádelas para Production/Preview/Development y haz **Redeploy**.
- Comprueba la URL real del despliegue en `PUBLIC_WEB_URL` de tu `.env` (o en el dashboard de Vercel).
- Tras un cambio en `scripts/seed.ts`, ejecuta `npm run db:seed` contra la BD de producción para
  añadir platos/cócteles nuevos (es idempotente: actualiza por nombre, no duplica).
- Si la BD es anterior al historial por sesión, ejecuta una vez
  `npx tsx scripts/add-sesion-pedidos.ts` para añadir `pedidos.sesion_token`.
- Para los microservicios de pago ejecuta `npx tsx scripts/add-microservicios-pagos.ts`
  (añade `yape` al enum y los campos `transaccion_id`/`detalle`).

### Cobros reales con tarjeta

1. Crea cuenta en **Mercado Pago** o **Niubiz** y obtén tus credenciales.
2. En Vercel → Environment Variables agrega (según tu pasarela):
   - `MERCADOPAGO_ACCESS_TOKEN` (privado, servidor) y `VITE_MERCADOPAGO_PUBLIC_KEY` (público, navegador).
   - O `NIUBIZ_ACCESS_TOKEN` (si usas Niubiz).
   - Si hay ambas, gana Mercado Pago.
3. Haz **Redeploy**. En `/caja`, al elegir Tarjeta aparece el formulario que tokeniza los datos
   directamente con la pasarela; el servidor solo recibe el token, nunca el número de tarjeta.
4. **Yape y transferencia no son APIs públicas**: requieren convenio/negocio con el proveedor.
   Hasta entonces funcionan por número de operación (referencia) y confirmación en caja.
5. Sin credenciales, todos los métodos siguen en **modo demostración** (`DEMO-...`).
- `vercel.json` incluye un rewrite SPA para que `/mesa/:token`, `/caja`, etc. sirvan `index.html` sin afectar `/api`.

## 3. Inicializar la BD (una vez)

```bash
# BD existente:
npm run db:migrate
npm run db:seed

# BD nueva:
npm run db:push
npm run db:seed
```

## 4. QR con la URL final

1. Actualiza `PUBLIC_WEB_URL` con la URL de Vercel y haz **Redeploy**.
2. Entra a `/login` como `admin@restaurante.com` / `123456`.
3. En **QR de mesas** se regeneran con el dominio nuevo. Imprímelos.

## Desarrollo local

```bash
npm install
copy .env.example .env
npm run dev        # Vite + API en http://localhost:3000
```

El servidor `server/dev.ts` monta la API (Express) y Vite en modo middleware en el mismo puerto.
Los mismos handlers se usan en local y en Vercel (`src/handlers/`).

## Prueba automática

Con la app desplegada, ejecuta la batería completa de pruebas (crea un pedido de prueba y lo entrega):

```bash
APP_URL=https://resto-bar-38sw.vercel.app npm run test:smoke
```

Verifica health, carta, ingredientes, login de los 4 roles (admin, caja, cocina y mozo),
QR de mesas, bloqueo por sesión, pedido, pago, comanda en cocina, permisos del mozo
(ve comandas y entrega, pero no cobra ni inicia preparación), entrega, liberación de mesa
y que el frontend sirva React.

## Roles

| Rol | Ruta al entrar | Permisos |
|---|---|---|
| Admin | `/admin/mesas` | Todo |
| Cajero | `/caja` | Cobrar pedidos y liberar mesas |
| Cocina | `/cocina` | Ver comandas y avanzar estados |
| Mozo | `/salon` | Ver comandas listas, marcar entregas y liberar mesas. **No cobra** |

Si la BD ya existía antes de añadir el mozo, ejecuta `npm run db:seed` para crear el usuario
`mozo@restaurante.com` / `123456` (y `npm run db:push` si el enum `rol` aún no lo incluye).

## Checklist

- [ ] `npm run typecheck` sin errores.
- [ ] `npm run build` genera `dist/`.
- [ ] `npm run test:smoke` termina con "Todo correcto".
- [ ] La portada carga y **Probar la carta** abre una mesa con ingredientes.
- [ ] El pedido aparece en `/caja` en menos de 3s.
- [ ] Al cobrar, la comanda aparece en `/cocina` en menos de 3s.
- [ ] Segundo escaneo del QR → "Mesa ocupada" (409).
- [ ] `https://tu-app.vercel.app/api/carta` responde JSON.
- [ ] Los QR apuntan al dominio de Vercel.

## Solución de problemas

| Síntoma | Causa | Solución |
|---|---|---|
| Build falla "Faltan variables..." | Env vars no configuradas | Agrégalas en Vercel y redeploy |
| Error conectando a NeonDB | URL sin `?sslmode=require` | Corrige `DATABASE_URL` |
| `/api/...` da 404 en Vercel | Root Directory mal puesto | Debe ser la raíz; Vercel detecta `api/` |
| Páginas como `/caja` dan 404 | Rewrite SPA ausente | Revisa `vercel.json` |
| QR abren `localhost:3000` | `PUBLIC_WEB_URL` viejo | Actualízalo y abre `/admin/mesas` |
| Login no funciona | `JWT_SECRET` distinto | Usa el mismo valor o vuelve a entrar |

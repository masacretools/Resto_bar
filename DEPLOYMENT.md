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
| `PUBLIC_WEB_URL` | `https://tu-app.vercel.app` |

No hace falta `NEXT_PUBLIC_API_URL`: el cliente llama a `/api/...` en el mismo dominio.

`scripts/check-env.mjs` falla el build si falta alguna variable cuando `VERCEL=1`.

## 2. Configuración del proyecto

- **Framework**: Vite (detectado por `vercel.json`).
- **Root Directory**: la raíz del repo.
- **Build Command**: `npm run build` → `node scripts/check-env.mjs && vite build`.
- **Output Directory**: `dist`.
- Vercel detecta automáticamente la carpeta `api/` y crea una función por archivo.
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

## Checklist

- [ ] `npm run typecheck` sin errores.
- [ ] `npm run build` genera `dist/`.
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

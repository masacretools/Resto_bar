# Restaurante Sabores

Sistema completo de restaurante hecho con **Vite + React + TypeScript**:
carta digital con QR, pedidos desde el celular, cobro en caja y comandas en cocina.

El "backend" son **funciones serverless de Vercel** en la carpeta `/api`. Todo se despliega en un solo proyecto de Vercel.

## Arquitectura

```
Vite + React (dist/)  ──/api/...──▶  1 función serverless (api/[...path].ts)  ──▶  NeonDB
```

En local, `npm run dev` levanta **Vite y la API juntos en :3000** mediante un servidor Express con Vite en modo middleware. Un solo comando, un solo puerto.

> La cocina y caja consultan el estado cada 3 segundos (polling). No se usa Socket.IO porque Vercel es serverless.

### Flujo de estados

```
pendiente_pago ──(caja cobra)──▶ recibido ──▶ en_preparacion ──▶ listo ──▶ entregado
     ▲                              │
     └────(comensal envía pedido)────┘
```

La cocina **no ve** el pedido hasta que caja registra el pago. Al entregar, la mesa se libera.

## Estructura

```
restaurante/
├── api/[...path].ts         Única función serverless (22 rutas enrutadas)
├── server/                  Servidor de desarrollo (Express + Vite middleware)
├── src/
│   ├── pages/               Home, Login, Mesa, Caja, Cocina, AdminMesas
│   ├── components/          AuthGuard, EstadoBadge, DemoMesaButton, RegistrarSW
│   ├── handlers/            Lógica compartida por la API y el dev server
│   ├── db/                  Drizzle + conexión NeonDB
│   └── lib/                 http, auth, sesión, tipos, polling, api del cliente
├── scripts/                 migrate.ts, seed.ts, check-env.mjs
├── public/                  PWA (manifest, service worker, icono)
├── index.html
├── vite.config.ts
├── vercel.json
└── DEPLOYMENT.md
```

## Instalación local

```bash
npm install
copy .env.example .env       # Windows: edita .env con tu DATABASE_URL

npm run db:migrate           # columnas (idempotente)
npm run db:seed              # carta, 10 mesas, usuarios
npm run dev                  # http://localhost:3000
```

Si la BD es nueva: `npm run db:push` en vez de `db:migrate`.

Scripts: `npm run build` (Vite → `dist/`), `npm run typecheck`, `npm run preview`.

## Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@restaurante.com` | `123456` |
| Cajero | `caja@restaurante.com` | `123456` |
| Cocina | `cocina@restaurante.com` | `123456` |

## Funciones

- Carta con descripción, **ingredientes**, alérgenos, filtros y buscador.
- **QR con sesión**: el primero que escanea toma la mesa; otros reciben 409 "Mesa ocupada".
- Pago en caja (efectivo/tarjeta/transferencia) → nace la comanda.
- Cocina actualiza sola cada 3s y avanza los estados.
- Panel admin: ver/imprimir QR, crear mesas y liberar mesas.
- **Cloudinary**: `/admin/productos` permite subir fotos de platos (subida firmada desde el servidor) y verlas en la carta.
- PWA instalable.

## Probar el flujo

1. `http://localhost:3000` → **Probar la carta**.
2. Arma el pedido y envíalo → *Pendiente de pago*.
3. `/caja` (cajero) → **Cobrar efectivo**.
4. `/cocina` (cocina) → la comanda aparece sola.
5. Llévala a *entregado*: la mesa se libera.

## Despliegue

Un solo deploy en Vercel: ver **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

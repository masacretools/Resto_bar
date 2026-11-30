# Restaurante Sabores

Sistema completo de restaurante hecho con **Vite + React + TypeScript**:
carta digital con QR, pedidos desde el celular, cobro en caja y comandas en cocina.

El "backend" son **funciones serverless de Vercel** en la carpeta `/api`. Todo se despliega en un solo proyecto de Vercel.

## Arquitectura

```
Vite + React (dist/)  ──/api/...──▶  1 función serverless (api/handler.bundle.mjs)  ──▶  NeonDB
```

En local, `npm run dev` levanta **Vite y la API juntos en :3000** mediante un servidor Express con Vite en modo middleware. Un solo comando, un solo puerto.

> La portada (`/`) es **exclusiva del personal**. El comensal entra únicamente escaneando el QR de
> su mesa (`/mesa/:token`), que abre la carta directamente. Las tarjetas de QR imprimibles incluyen
> la cinta "Carta digital ✦ Pago en caja ✦ Comanda en vivo ✦ Sesión por QR" y los "Tres pasos,
> cero esperas".

> La cocina y caja consultan el estado cada 3 segundos (polling). No se usa Socket.IO porque Vercel es serverless.

### Flujo de estados

```
pendiente_pago ──(caja cobra)──▶ recibido ──▶ en_preparacion ──▶ listo ──▶ entregado
     ▲                              │                              │         │
     └────(comensal envía pedido)────┘                    (cocina)  (mozo)
```

La cocina **no ve** el pedido hasta que caja registra el pago. La cocina termina en **listo**;
quien entrega al comensal es el **mozo**, y al entregarse la mesa se libera.

## Estructura

```
restaurante/
├── api/handler.bundle.mjs   Única función serverless (22 rutas, generada por el build)
├── src/api-handler.ts       Código fuente del handler (firma Web + adaptador Node)
├── server/                  Servidor de desarrollo (Express + Vite middleware)
├── src/
│   ├── pages/               Home, Login, Mesa, Caja, Cocina, Mozos, AdminMesas, AdminProductos
│   ├── components/          AuthGuard, EstadoBadge, DemoMesaButton, RegistrarSW
│   ├── handlers/            Lógica compartida por la API y el dev server
│   ├── db/                  Drizzle + conexión NeonDB
│   └── lib/                 http, auth, sesión, tipos, polling, api del cliente
├── scripts/                 migrate.ts, seed.ts, bundle-api.mjs, check-env.mjs, smoke-test.mjs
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

### Generar el JWT_SECRET

El `JWT_SECRET` es la llave con la que se **firma y verifica** el token de sesión.
No es un token: tú no tienes que generar tokens a mano. La app lo hace sola al hacer login.

Para generar un secreto seguro (48 bytes en hexadecimal):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Copia el resultado y pégalo en `.env`:

```env
JWT_SECRET=<pega-aqui-el-valor-generado>
```

> ⚠️ Usa el **mismo** valor en local y en Vercel
> (*Project Settings → Environment Variables*, para Production, Preview y Development)
> y haz **Redeploy**. Si cambias el secreto, los tokens ya emitidos dejan de ser válidos
> y los usuarios deben iniciar sesión de nuevo. Nunca subas `.env` a Git.

Scripts: `npm run build` (Vite → `dist/`), `npm run typecheck`, `npm run preview`.

## Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@restaurante.com` | `123456` |
| Cajero | `caja@restaurante.com` | `123456` |
| Cocina | `cocina@restaurante.com` | `123456` |
| Mozo | `mozo@restaurante.com` | `123456` |

## Funciones

- **Asistente virtual** en la vista del comensal: recomienda el plato más pedido (desde datos reales),
  explica ingredientes y alérgenos, muestra precios/categorías y permite agregar platos al pedido
  desde el chat. Funciona con reglas sobre la carta (sin APIs de IA ni credenciales).
- 6 categorías (Entradas, Platos principales, Postres, **Cócteles**, Bebidas y Cervezas) y 30 productos.
  Los 11 platos y cócteles más representativos llevan foto real de Wikimedia Commons (revisadas una por una para que coincidan con el nombre); los demás muestran un emoji.
  `/admin/productos` permite cambiar cualquier foto por una subida a Cloudinary o por una URL.
- **QR con sesión**: el primero que escanea toma la mesa; otros reciben 409 "Mesa ocupada".
- El comensal ve **solo los pedidos de su sesión actual**; al liberar la mesa desaparecen de su vista,
  pero **cocina y admin** pueden consultar el historial completo por mesa desde `/cocina` y `/admin/mesas`.
- **Pagos**: efectivo, **Yape**, **Plin**, transferencia y tarjeta. Cada uno es un adaptador
  independiente en `src/services/pagos/`. Por ahora funcionan en modo demostración (referencia de
  operación); las pasarelas reales se dejan para después. Ver variables en `.env.example`.
- **Boleta imprimible**: al cobrar en caja se muestra una boleta con platos, total, método de pago
  y número de operación. El comensal también puede verla desde "Tus pedidos" con **Ver boleta**.
- Cocina actualiza sola cada 3s y avanza hasta **listo** (no marca entregado).
- **Gestión de carta desde cocina**: botón "Gestionar carta" permite editar precios, marcar platos
  agotados/disponibles y agregar platos. Admin mantiene `/admin/productos` con la edición completa.
- **Mozo** (`/salon`): ve comandas listas, marca entregas y libera mesas. No puede cobrar ni iniciar preparación.
- Panel admin: ver/imprimir QR, crear mesas y liberar mesas.
- **Cloudinary**: `/admin/productos` permite subir fotos de platos (subida firmada desde el servidor) y verlas en la carta.
- PWA instalable.

## Probar el flujo

1. `http://localhost:3000` → **Probar la carta**.
2. Arma el pedido y envíalo → *Pendiente de pago*.
3. `/caja` (cajero) → **Cobrar efectivo**.
4. `/cocina` (cocina) → la comanda aparece sola.
5. Como cocina, llévala solo a *listo*.
6. Entra a `/salon` como mozo (`mozo@restaurante.com`) y marca *entregado*: la mesa se libera.

## Despliegue

Un solo deploy en Vercel: ver **[DEPLOYMENT.md](./DEPLOYMENT.md)**.

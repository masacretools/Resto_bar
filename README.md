# Restaurante Sabores

Sistema completo de restaurante: carta digital con QR, pedidos desde el celular del comensal, cobro en caja y comandas en vivo en cocina.

## Arquitectura

```
Celular (QR)  ──┐
Cajero        ──┼──▶ Next.js (Vercel) ──HTTP REST──▶ Express (Railway/Render) ──▶ NeonDB
Cocina        ──┘                      └──Socket.IO──▶ Express ──▶ eventos en vivo
```

### Flujo de estados

```
pendiente_pago ──(caja cobra)──▶ recibido ──▶ en_preparacion ──▶ listo ──▶ entregado
     ▲                              │
     └────(comensal envía pedido)────┘
```

La cocina **no ve** el pedido hasta que caja registra el pago.

## Estructura

```
restaurante/
├── backend/                  Express + TypeScript + Drizzle + Socket.IO
│   ├── src/
│   │   ├── db/              schema, conexión y seed
│   │   ├── middleware/      JWT + roles
│   │   ├── routes/          auth, carta, mesas, pedidos, pagos
│   │   ├── services/        armado del resumen de pedidos
│   │   ├── socket/          eventos en tiempo real
│   │   ├── types.ts
│   │   └── index.ts
│   ├── drizzle.config.ts
│   └── .env.example
├── frontend/                 Next.js + TypeScript + Tailwind (PWA)
│   ├── src/app/
│   │   ├── mesa/[token]/    carta y pedido del comensal
│   │   ├── caja/            cola de cobro
│   │   ├── cocina/          comandas en vivo
│   │   ├── login/
│   │   └── page.tsx
│   ├── src/components/      AuthGuard, EstadoBadge, RegistrarSW
│   ├── src/lib/             api, socket, types
│   └── public/              manifest, service worker, icono
└── README.md
```

## Instalación

### 1. Base de datos (NeonDB)

1. Crea un proyecto gratuito en [neon.tech](https://neon.tech).
2. Copia la *connection string* (incluye `?sslmode=require`).

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env      # en Windows: copy .env.example .env
```

Edita `backend/.env` con tu `DATABASE_URL`, un `JWT_SECRET` largo y aleatorio, y los URLs.

```bash
npm run db:push     # crea las tablas en NeonDB (primera vez)
npm run db:migrate  # aplica columnas nuevas en BDs ya existentes
npm run db:seed     # carga categorías, productos, 10 mesas y usuarios
npm run dev         # http://localhost:4000
```

Al correr el seed se imprimen las 10 URLs de QR, por ejemplo:
`http://localhost:3000/mesa/a1b2c3...`

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # en Windows: copy .env.example .env.local
npm run dev         # http://localhost:3000
```

## Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@restaurante.com` | `123456` |
| Cajero | `caja@restaurante.com` | `123456` |
| Cocina | `cocina@restaurante.com` | `123456` |

## Probar el flujo completo

1. Abre una URL de mesa (del output del seed) en el celular o en otra pestaña.
2. Agrega productos y pulsa **Enviar pedido**. Verás el estado *Pendiente de pago* y **la cocina aún no lo ve**.
3. Entra a `/caja` con la cuenta de cajero. Aparece el pedido en vivo. Pulsa **Cobrar efectivo**.
4. Entra a `/cocina` con la cuenta de cocina. La comanda aparece sola, sin recargar.
5. Avanza la comanda: *Empezar preparación → Marcar listo → Marcar entregado*. El comensal ve el cambio en su pantalla.

## Carta elaborada y sesión por QR

La carta del comensal muestra para cada plato:

- Descripción.
- **Ingredientes** (campo `ingredientes` en `productos`).
- Alérgenos (aviso destacado).
- Filtro por categoría y buscador por plato o ingrediente.

El bloqueo del QR funciona así:

1. El primer escaneo llama a `POST /api/mesas/:token/sesion`, que "toma" la mesa y devuelve un `sesionToken`.
2. Ese token se guarda en `sessionStorage` del navegador del comensal y se envía como header `x-sesion-mesa` en sus pedidos.
3. Otra persona que escanee el mismo QR sin ese token recibe **409 Mesa ocupada** y no puede pedir.
4. La mesa se libera automáticamente cuando cocina marca el pedido como `entregado`, o manualmente desde `/admin/mesas` (botón **Liberar mesa**).

> Nota: por diseño solo hay una sesión activa por QR. Si varias personas comparten mesa, la primera que escanea es quien puede pedir; el resto puede pedir "de viva voz" o compartir el mismo dispositivo. Si prefieres varios comensales por mesa, dime y lo adaptamos a varias sesiones.

## Generar un QR para imprimir

Solo administrador:

```bash
curl -X POST http://localhost:4000/api/mesas \
  -H "Authorization: Bearer <TOKEN_ADMIN>" \
  -H "Content-Type: application/json" \
  -d '{"numero":"11"}'
```

Responde con `{ url, qr }`, donde `qr` es un data URL PNG listo para mostrar o imprimir.

## API REST

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | público | Login, devuelve JWT |
| GET | `/api/carta` | público | Categorías con productos |
| GET | `/api/mesas/demo` | público | Mesa de ejemplo para probar la carta |
| GET | `/api/mesas/:token` | público | Datos de la mesa desde el QR |
| POST | `/api/mesas/:token/sesion` | público | Tomar/reanudar la sesión del QR |
| POST | `/api/mesas/:token/liberar` | cajero/admin | Liberar la mesa |
| POST | `/api/pedidos` | público* | Crear pedido (`token`, `items`). Requiere header `x-sesion-mesa` |
| GET | `/api/pedidos/mesa/:token` | público* | Pedidos de la mesa. Requiere header `x-sesion-mesa` |
| GET | `/api/pedidos/pendientes` | cajero/admin | Cola de cobro |
| GET | `/api/pedidos/cocina` | cocina/admin | Comandas activas |
| PATCH | `/api/pedidos/:id/estado` | cocina/admin | Avanzar comanda |
| POST | `/api/pagos` | cajero/admin | Registrar pago → dispara comanda |
| GET/POST | `/api/mesas` | admin | Listar / crear mesas con QR |

\* Público, pero con sesión de mesa vigente. Sin el header `x-sesion-mesa` cuando la mesa está ocupada, responde 409.

## Eventos Socket.IO

| Evento | Emitido por | Escuchan | Momento |
|---|---|---|---|
| `pedido:actualizado` | servidor | caja, mesa | Pedido creado o cambiado de estado |
| `comanda:nueva` | servidor | cocina | Caja registró el pago |

El cliente se suscribe con `suscribir:cocina`, `suscribir:caja` o `suscribir:mesa` (con el token).

## Despliegue

- **Frontend:** Vercel → framework Next.js, variable `NEXT_PUBLIC_API_URL` con la URL pública del backend.
- **Backend:** Railway o Render → servicio Node, variables `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `PUBLIC_WEB_URL`, `PORT`.

> ⚠️ El backend **no va en Vercel**: Socket.IO necesita un servidor persistente y Vercel es serverless.

## Próximos pasos sugeridos

- Panel admin para crear/editar productos y precios.
- Impresora térmica en cocina (ORM → comandera).
- Dashboard de ventas y cierre de caja.
- Propina y división de cuenta entre comensales.
- Notificaciones push cuando el plato esté listo.

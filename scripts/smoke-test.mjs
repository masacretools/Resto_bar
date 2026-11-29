/**
 * Prueba de humo completa. Uso:
 *   npm run test:smoke                       (contra http://localhost:3000)
 *   APP_URL=https://tu-app.vercel.app npm run test:smoke
 *
 * Crea un pedido de prueba y lo marca como entregado para liberar la mesa.
 */
const base = (process.env.APP_URL ?? process.argv[2] ?? 'http://localhost:3000').replace(/\/+$/, '');

let fallos = 0;

function verificar(nombre, condicion, detalle = '') {
  if (condicion) {
    console.log(`  ✅ ${nombre}${detalle ? ` — ${detalle}` : ''}`);
  } else {
    fallos += 1;
    console.log(`  ❌ ${nombre}${detalle ? ` — ${detalle}` : ''}`);
  }
}

async function pedir(path, opciones = {}) {
  const res = await fetch(`${base}${path}`, {
    ...opciones,
    headers: { 'Content-Type': 'application/json', ...(opciones.headers ?? {}) },
    signal: AbortSignal.timeout(20000),
  });
  const texto = await res.text();
  let data;
  try {
    data = JSON.parse(texto);
  } catch {
    data = texto;
  }
  return { status: res.status, data };
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

async function login(email) {
  const r = await pedir('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password: '123456' }),
  });
  return r.data?.token;
}

console.log(`\n🔍 Probando ${base}\n`);

try {
  const salud = await pedir('/api/health');
  verificar('health', salud.status === 200 && salud.data?.ok === true, JSON.stringify(salud.data));
  verificar('BD configurable', salud.data?.database === true);
  verificar('JWT configurable', salud.data?.jwt === true);

  const carta = await pedir('/api/carta');
  verificar('carta', carta.status === 200 && Array.isArray(carta.data), `${carta.data?.length ?? 0} categorías`);
  const conIngredientes = (carta.data ?? []).flatMap((c) => c.productos ?? []).filter((p) => p.ingredientes);
  verificar('ingredientes', conIngredientes.length > 0, `${conIngredientes.length} platos`);

  const admin = await login('admin@restaurante.com');
  const cajero = await login('caja@restaurante.com');
  const cocina = await login('cocina@restaurante.com');
  const mozo = await login('mozo@restaurante.com');
  verificar('login de los 4 roles', Boolean(admin && cajero && cocina && mozo));

  const cobroMozo = await pedir('/api/pedidos/pendientes', { headers: bearer(mozo) });
  verificar('mozo no puede cobrar', cobroMozo.status === 403, `HTTP ${cobroMozo.status}`);

  const qr = await pedir('/api/mesas/qr-todos', { headers: bearer(admin) });
  const mesas = Array.isArray(qr.data) ? qr.data : [];
  verificar('QR de mesas', qr.status === 200 && mesas.length > 0, `${mesas.length} mesas`);
  verificar('URL de QR apunta a /mesa/', mesas.every((m) => m.url?.includes('/mesa/')), mesas[0]?.url);
  verificar(
    'QR son PNG válidos',
    mesas.every((m) => m.qr?.startsWith('data:image/png;base64,')),
  );

  const demo = await pedir('/api/mesas/demo');
  const tokenMesa = demo.data?.token;
  verificar('mesa demo', demo.status === 200 && Boolean(tokenMesa), `mesa ${demo.data?.numero}`);

  await pedir(`/api/mesas/${tokenMesa}/liberar`, { method: 'POST', headers: bearer(admin) });

  const sesion = await pedir(`/api/mesas/${tokenMesa}/sesion`, {
    method: 'POST',
    body: '{}',
  });
  const tokenSesion = sesion.data?.sesionToken;
  verificar('abrir sesión QR', sesion.status === 200 && Boolean(tokenSesion));

  const repetido = await pedir(`/api/mesas/${tokenMesa}/sesion`, {
    method: 'POST',
    body: '{}',
  });
  verificar('bloqueo de QR', repetido.status === 409, `HTTP ${repetido.status}`);

  const productoId = carta.data?.[0]?.productos?.[0]?.id;
  const pedido = await pedir('/api/pedidos', {
    method: 'POST',
    headers: { 'x-sesion-mesa': tokenSesion },
    body: JSON.stringify({ token: tokenMesa, items: [{ productoId, cantidad: 1 }] }),
  });
  verificar('crear pedido', pedido.status === 201, `#${pedido.data?.id} ${pedido.data?.estado}`);

  const sinSesion = await pedir('/api/pedidos', {
    method: 'POST',
    body: JSON.stringify({ token: tokenMesa, items: [{ productoId, cantidad: 1 }] }),
  });
  verificar('pedido sin sesión rechazado', sinSesion.status === 409, `HTTP ${sinSesion.status}`);

  const pago = await pedir('/api/pagos', {
    method: 'POST',
    headers: bearer(cajero),
    body: JSON.stringify({ pedidoId: pedido.data?.id, metodo: 'efectivo' }),
  });
  verificar('pago en caja', pago.status === 201 && pago.data?.estado === 'recibido');

  const cocinaR = await pedir('/api/pedidos/cocina', { headers: bearer(cocina) });
  verificar(
    'comanda visible en cocina',
    (cocinaR.data ?? []).some((p) => p.id === pedido.data?.id),
  );

  const salonR = await pedir('/api/pedidos/cocina', { headers: bearer(mozo) });
  verificar('mozo ve las comandas', salonR.status === 200, `HTTP ${salonR.status}`);
  const cambioMozo = await pedir(`/api/pedidos/${pedido.data?.id}/estado`, {
    method: 'PATCH', headers: bearer(mozo),
    body: JSON.stringify({ estado: 'en_preparacion' }),
  });
  verificar('mozo no puede iniciar preparación', cambioMozo.status === 403, `HTTP ${cambioMozo.status}`);

  const entregaCocina = await pedir(`/api/pedidos/${pedido.data?.id}/estado`, {
    method: 'PATCH',
    headers: bearer(cocina),
    body: JSON.stringify({ estado: 'entregado' }),
  });
  verificar('cocina no puede entregar', entregaCocina.status === 403, `HTTP ${entregaCocina.status}`);

  const entrega = await pedir(`/api/pedidos/${pedido.data?.id}/estado`, {
    method: 'PATCH',
    headers: bearer(mozo),
    body: JSON.stringify({ estado: 'entregado' }),
  });
  verificar('mozo entrega el pedido', entrega.status === 200 && entrega.data?.estado === 'entregado');

  const liberada = await pedir(`/api/mesas/${tokenMesa}/sesion`, {
    method: 'POST',
    body: '{}',
  });
  verificar('mesa liberada tras entregar', liberada.status === 200);

  const inicio = await fetch(base, { signal: AbortSignal.timeout(20000) });
  const html = await inicio.text();
  verificar('frontend sirve React', html.includes('id="root"') && html.includes('/src/main.tsx'));
} catch (error) {
  fallos += 1;
  console.error(`  ❌ Error de red: ${error.message}`);
}

console.log(`\n${fallos === 0 ? '🎉 Todo correcto' : `⚠ ${fallos} fallos`}\n`);
process.exit(fallos === 0 ? 0 : 1);

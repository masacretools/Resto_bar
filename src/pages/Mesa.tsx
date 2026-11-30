
import { CheckCircle2, Lock, RefreshCw, Search, ShoppingBag } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AsistenteVirtual } from '@/components/AsistenteVirtual';
import { Boleta } from '@/components/Boleta';
import { PedidoActual } from '@/components/PedidoActual';
import {
  ApiError,
  api,
  guardarSesion,
  leerSesion,
} from '@/lib/api';
import type { Categoria, Pedido, Producto } from '@/lib/types';
import { usePolling } from '@/lib/usePolling';

interface ItemCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

export function Mesa() {
  const { token: tokenParam } = useParams<{ token: string }>();
  const token = String(tokenParam ?? '');

  const [carta, setCarta] = useState<Categoria[]>([]);
  const [numeroMesa, setNumeroMesa] = useState('');
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carrito, setCarrito] = useState<Record<number, ItemCarrito>>({});
  const [sesion, setSesion] = useState<string | null>(null);
  const [ocupada, setOcupada] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [confirmado, setConfirmado] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [boleta, setBoleta] = useState<Pedido | null>(null);
  const [categoriaActiva, setCategoriaActiva] = useState<number | 'todas'>('todas');
  const [busqueda, setBusqueda] = useState('');
  // Paginación estilo libro: una categoría por "página" de la carta.
  const [pagina, setPagina] = useState(0);
  const [pasando, setPasando] = useState<'avanzar' | 'retroceder' | null>(null);
  const toqueInicio = useRef<number | null>(null);
  // StrictMode ejecuta el efecto dos veces en desarrollo; solo abrimos sesión una.
  const iniciada = useRef(false);

  const sesionRef = useRef<string | null>(null);

  /** Abre (o reabre) la sesión de la mesa. Actualiza storage y estado. */
  const iniciarSesion = useCallback(async (tokenMesa: string, reabrir = false) => {
    const guardada = reabrir ? undefined : leerSesion(tokenMesa) ?? undefined;
    const respuesta = await api.abrirSesion(tokenMesa, guardada);
    guardarSesion(tokenMesa, respuesta.sesionToken);
    sesionRef.current = respuesta.sesionToken;
    setSesion(respuesta.sesionToken);
    return respuesta;
  }, []);

  const cargandoRef = useRef(false);

  const cargar = useCallback(async () => {
    // Evita que dos polls se solapen y se pisen (causa del parpadeo).
    if (cargandoRef.current) return;
    cargandoRef.current = true;
    try {
      // 1) Primero la mesa: decidimos con qué sesión trabajar.
      const mesa = await api.getMesa(token);

      if (mesa.bloqueada && sesionRef.current && mesa.sesionToken && mesa.sesionToken !== sesionRef.current) {
        // Otra sesión tomó la mesa. No la robamos: mostramos "ocupada" estable.
        setOcupada(true);
        return;
      }

      if (!mesa.bloqueada && sesionRef.current) {
        // El mozo liberó la mesa: abrimos una sesión nueva una sola vez,
        // conservando la anterior para seguir viendo pedidos y boletas.
        window.sessionStorage.setItem('mesa_sesion_anterior_' + token, sesionRef.current);
        const respuesta = await api.abrirSesion(token);
        guardarSesion(token, respuesta.sesionToken);
        sesionRef.current = respuesta.sesionToken;
        setSesion(respuesta.sesionToken);
        setPedidos([]);
      }

      // 2) Ahora sí, con la sesión ya sincronizada, pedimos carta e historial.
      const [categorias, historial] = await Promise.all([
        api.getCarta(),
        api.pedidosDeMesa(token),
      ]);
      setNumeroMesa(mesa.numero);
      setCarta(categorias);
      setPedidos(historial);
      setOcupada(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        // Solo marcamos ocupada si de verdad otra sesión tiene la mesa.
        const mesa = await api.getMesa(token).catch(() => null);
        if (mesa?.bloqueada && mesa.sesionToken !== sesionRef.current) setOcupada(true);
      } else {
        setError(err instanceof Error ? err.message : 'No se pudo cargar la carta');
      }
    } finally {
      cargandoRef.current = false;
      setCargando(false);
    }
  }, [token]);

  const iniciar = useCallback(async (forzar = false) => {
    if (iniciada.current && !forzar) return;
    iniciada.current = true;
    setCargando(true);
    setOcupada(false);
    setError('');
    try {
      const respuesta = await iniciarSesion(token);
      setNumeroMesa(respuesta.numero);
      await cargar();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setOcupada(true);
      } else {
        setError(err instanceof Error ? err.message : 'No se pudo abrir la mesa');
      }
    } finally {
      setCargando(false);
    }
  }, [token, cargar, iniciarSesion]);

  useEffect(() => {
    iniciar();
  }, [iniciar]);

  // Consulta el estado cada 3s: funciona en Vercel sin WebSocket.
  usePolling(() => {
    if (sesion) void cargar();
  }, 3000);

  const items = Object.values(carrito);
  const total = items.reduce((suma, item) => suma + item.precio * item.cantidad, 0);

  const categoriasVisibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return carta
      .filter((c) => (q || categoriaActiva === 'todas') || c.id === categoriaActiva)
      .map((c) => ({
        ...c,
        productos: c.productos.filter((p) => {
          if (!q) return true;
          return [p.nombre, p.descripcion, p.ingredientes]
            .filter(Boolean)
            .some((texto) => texto!.toLowerCase().includes(q));
        }),
      }))
      .filter((c) => c.productos.length > 0);
  }, [carta, categoriaActiva, busqueda]);

  // En modo carta (sin búsqueda) mostramos una sola categoría por página.
  const paginas = categoriasVisibles;
  const paginaSegura = Math.min(pagina, Math.max(0, paginas.length - 1));
  const paginaActual = busqueda.trim() ? paginas : paginas.slice(paginaSegura, paginaSegura + 1);

  function irAPagina(destino: number) {
    if (paginas.length === 0) return;
    const nuevo = Math.max(0, Math.min(destino, paginas.length - 1));
    if (nuevo === paginaSegura) return;
    setPasando(nuevo > paginaSegura ? 'avanzar' : 'retroceder');
    setPagina(nuevo);
    // limpiamos la animación cuando termina
    window.setTimeout(() => setPasando(null), 420);
  }

  function elegirCategoria(id: number | 'todas') {
    setCategoriaActiva(id);
    setBusqueda('');
    if (id === 'todas') {
      setPagina(0);
    } else {
      const indice = carta.findIndex((c) => c.id === id);
      if (indice >= 0) {
        setPasando('avanzar');
        setPagina(indice);
        window.setTimeout(() => setPasando(null), 420);
      }
    }
  }

  function onTouchStart(e: React.TouchEvent) {
    toqueInicio.current = e.touches[0]?.clientX ?? null;
  }

  function onTouchEnd(e: React.TouchEvent) {
    if (toqueInicio.current === null || busqueda.trim()) return;
    const fin = e.changedTouches[0]?.clientX ?? 0;
    const distancia = fin - toqueInicio.current;
    toqueInicio.current = null;
    // Deslizar a la derecha → página anterior; a la izquierda → siguiente.
    if (distancia > 60) irAPagina(paginaSegura - 1);
    else if (distancia < -60) irAPagina(paginaSegura + 1);
  }

  function agregar(producto: Producto) {
    setCarrito((prev) => {
      const actual = prev[producto.id] ?? {
        productoId: producto.id,
        nombre: producto.nombre,
        precio: Number(producto.precio),
        cantidad: 0,
      };
      return { ...prev, [producto.id]: { ...actual, cantidad: actual.cantidad + 1 } };
    });
  }

  function quitar(productoId: number) {
    setCarrito((prev) => {
      const actual = prev[productoId];
      if (!actual) return prev;
      if (actual.cantidad === 1) {
        const copia = { ...prev };
        delete copia[productoId];
        return copia;
      }
      return { ...prev, [productoId]: { ...actual, cantidad: actual.cantidad - 1 } };
    });
  }

  async function enviarPedido() {
    if (items.length === 0) return;
    setEnviando(true);
    setError('');
    try {
      const pedido = await api.crearPedido(
        token,
        items.map((i) => ({ productoId: i.productoId, cantidad: i.cantidad })),
      );
      setCarrito({});
      setConfirmado(pedido.id);
      // Mostramos el pedido de inmediato; el polling solo lo confirma después.
      setPedidos((prev) => [pedido, ...prev.filter((p) => p.id !== pedido.id)]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setOcupada(true);
      } else {
        setError(err instanceof Error ? err.message : 'No se pudo enviar el pedido');
      }
    } finally {
      setEnviando(false);
    }
  }

  if (ocupada) {
    return (
      <main className="textura-nocturna grano flex min-h-screen items-center justify-center p-6 text-crema">
        <div className="borde-dorado w-full max-w-md rounded-3xl bg-carbon/80 p-8 text-center shadow-2xl">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-ambar/15 text-ambar">
            <Lock size={30} />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold">Mesa {numeroMesa || 'ocupada'}</h1>
          <p className="mt-3 text-sm text-crema/60">
            Esta mesa ya fue tomada por otro comensal. Para evitar pedidos duplicados, solo se
            permite una sesión activa por QR.
          </p>
          <p className="mt-3 rounded-xl bg-crema/5 p-3 text-sm text-crema/50">
            Si eres tú, abre el enlace desde el mismo celular con el que escanearon el QR. Si el
            comensal terminó, pide al personal que libere la mesa.
          </p>
          <button
            type="button"
            onClick={() => void iniciar(true)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-ambar py-3 font-bold text-nocturno hover:bg-amber-300"
          >
            <RefreshCw size={16} /> Reintentar
          </button>
          <Link to="/" className="mt-4 block text-sm text-crema/45 hover:text-ambar">
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (cargando) {
    return <div className="textura-nocturna grid min-h-screen place-items-center text-crema/50">Abriendo mesa...</div>;
  }

  return (
    <main className="textura-nocturna grano min-h-screen pb-40 text-crema">
      <header className="borde-dorado border-b border-ambar/15 bg-nocturno/80 px-5 py-6 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-ambar text-lg font-extrabold text-nocturno shadow-lg brillo-ambar">
              {numeroMesa || '…'}
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-ambar/80">
                Restaurante Sabores
              </p>
              <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">Mesa {numeroMesa || '...'}</h1>
              <p className="mt-1 text-xs text-crema/50 sm:text-sm">
                Explora la carta y envía tu pedido.
              </p>
            </div>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/25">
            <Lock size={12} /> Sesión activa
          </span>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-4 max-w-4xl rounded-xl bg-red-500/10 p-3 text-sm text-red-300 ring-1 ring-red-500/30">{error}</div>
      )}

      {confirmado !== null && (
        <div className="mx-auto mt-4 flex max-w-4xl items-start gap-3 rounded-2xl bg-emerald-400/10 p-4 text-sm text-emerald-200 shadow-sm ring-1 ring-emerald-400/25">
          <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-emerald-400" />
          <p>
            <strong>¡Pedido #{confirmado} enviado!</strong> Pasa a caja a pagar. Tu comanda llegará a
            la cocina en cuanto se registre el pago.
          </p>
        </div>
      )}

      <PedidoActual pedidos={pedidos} onVerBoleta={setBoleta} />

      <section className="mx-auto max-w-5xl px-4 pt-6 sm:px-5">
        {/* Barra de herramientas sobre la carta */}
        <div className="sticky top-0 z-10 -mx-4 bg-nocturno/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">
          <div className="relative">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ambar/60" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar plato o ingrediente..."
              className="w-full rounded-2xl border border-ambar/20 bg-carbon/80 py-3 pl-11 pr-4 text-sm text-crema shadow-sm outline-none transition placeholder:text-crema/35 focus:border-ambar focus:ring-2 focus:ring-ambar/10"
            />
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => elegirCategoria('todas')}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                (busqueda.trim() ? categoriaActiva === 'todas' : paginaSegura === 0)
                  ? 'bg-ambar text-nocturno shadow-md'
                  : 'bg-carbon/80 text-crema/60 ring-1 ring-ambar/20 hover:bg-ambar/10 hover:text-ambar'
              }`}
            >
              Todos
            </button>
            {carta.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => elegirCategoria(c.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  (busqueda.trim() ? categoriaActiva === c.id : paginas[paginaSegura]?.id === c.id)
                    ? 'bg-ambar text-nocturno shadow-md'
                    : 'bg-carbon/80 text-crema/60 ring-1 ring-ambar/20 hover:bg-ambar/10 hover:text-ambar'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        </div>

        {/* La carta física: en móvil se pasa de página deslizando */}
        <div
          className="papel-carta relative my-6 touch-pan-y select-none px-7 py-12 sm:px-14 sm:py-16"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="relative">
            {/* Portada del menú */}
            <div className="text-center">
              <div className="separador-ornado mx-auto w-56">
                <span className="h-px flex-1 bg-[#9b7a46]/50" />
                <span className="diamante" />
                <span className="h-px flex-1 bg-[#9b7a46]/50" />
              </div>
              <p className="mt-5 text-[9px] font-bold uppercase tracking-[0.5em] text-[#9b7a46]">
                Restaurante Sabores
              </p>
              <h2 className="font-display mt-3 text-5xl font-bold italic tracking-tight text-[#3a2c1a] sm:text-6xl">
                Carta
              </h2>
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#8a6528]">
                Cocina & Bar · Edición de la casa
              </p>
              <div className="separador-ornado mx-auto mt-5 w-32">
                <span className="h-px flex-1 bg-[#9b7a46]/40" />
                <span className="diamante" />
                <span className="h-px flex-1 bg-[#9b7a46]/40" />
              </div>
              <p className="font-display mx-auto mt-5 max-w-md text-[13px] italic leading-relaxed text-[#6b5638]">
                Cada plato se prepara al momento con producto fresco. Recomendamos compartir y
                disfrutar sin prisa.
              </p>
            </div>

            {categoriasVisibles.length === 0 && (
              <p className="font-display py-16 text-center text-lg italic text-[#6b5638]">
                No encontramos platos con esa búsqueda.
              </p>
            )}

            <div
              key={paginaActual[0]?.id ?? 'busqueda'}
              className={
                pasando === 'avanzar'
                  ? 'pagina-avanzar'
                  : pasando === 'retroceder'
                    ? 'pagina-retroceder'
                    : ''
              }
            >
            {paginaActual.map((categoria, indice) => (
              <section key={categoria.id} className="mt-14 first:mt-12">
                <div className="flex items-center gap-4">
                  <span className="font-display text-sm italic text-[#9b7a46]">
                    {['I', 'II', 'III', 'IV', 'V', 'VI'][indice] ?? indice + 1}
                  </span>
                  <h3 className="font-display text-2xl font-bold uppercase tracking-[0.2em] text-[#3a2c1a] sm:text-3xl">
                    {categoria.nombre}
                  </h3>
                  <span className="h-px flex-1 bg-[#9b7a46]/35" />
                  <span className="font-display text-[11px] italic text-[#9b7a46]">
                    {categoria.productos.length} {categoria.productos.length === 1 ? 'opción' : 'opciones'}
                  </span>
                </div>

                <div className="mt-7 grid gap-x-10 gap-y-6 md:grid-cols-2">
                  {categoria.productos.map((producto, numero) => {
                    const enCarrito = carrito[producto.id]?.cantidad ?? 0;
                    return (
                      <article
                        key={producto.id}
                        className={`flex gap-3 border-b border-dotted border-[#9b7a46]/30 pb-5 ${
                          producto.disponible ? '' : 'opacity-50'
                        }`}
                      >
                        <span className="font-display mt-0.5 w-5 shrink-0 text-[11px] italic text-[#9b7a46]">
                          {String(numero + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline">
                            <h4 className="font-display text-[17px] font-bold leading-tight text-[#3a2c1a]">
                              {producto.nombre}
                            </h4>
                            <span className="precio-con-puntos" />
                            <span className="font-display shrink-0 text-[17px] font-bold text-[#8a6528]">
                              S/ {producto.precio}
                            </span>
                          </div>

                          {producto.descripcion && (
                            <p className="font-display mt-1 text-[12px] italic leading-snug text-[#6b5638]">
                              {producto.descripcion}
                            </p>
                          )}

                          {producto.ingredientes && (
                            <p className="mt-2 text-[10px] uppercase leading-snug tracking-wide text-[#6b5638]/80">
                              <span className="font-bold text-[#7a8a4a]">Ingredientes: </span>
                              {producto.ingredientes}
                            </p>
                          )}

                          {producto.alergenos && (
                            <p className="mt-1 text-[10px] uppercase tracking-wide text-[#9a5a2a]">
                              Alérgenos: {producto.alergenos}
                            </p>
                          )}

                          <div className="mt-3">
                            {producto.disponible ? (
                              enCarrito === 0 ? (
                                <button
                                  type="button"
                                  onClick={() => agregar(producto)}
                                  className="rounded-full border border-[#8a6528]/50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8a6528] transition hover:bg-[#8a6528] hover:text-[#f4eddd]"
                                >
                                  + Agregar
                                </button>
                              ) : (
                                <div className="inline-flex items-center gap-2 rounded-full border border-[#8a6528]/40 bg-[#8a6528]/10 px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => quitar(producto.id)}
                                    className="grid h-6 w-6 place-items-center rounded-full bg-[#8a6528] text-sm font-bold text-[#f4eddd]"
                                    aria-label={`Quitar una unidad de ${producto.nombre}`}
                                  >
                                    −
                                  </button>
                                  <span className="text-[10px] font-bold text-[#3a2c1a]">
                                    {enCarrito} en el pedido
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => agregar(producto)}
                                    className="grid h-6 w-6 place-items-center rounded-full bg-[#8a6528] text-sm font-bold text-[#f4eddd]"
                                    aria-label={`Agregar una unidad de ${producto.nombre}`}
                                  >
                                    +
                                  </button>
                                </div>
                              )
                            ) : (
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#9a5a2a]">
                                Agotado
                              </span>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
            </div>

            {/* Controles de página (tipo libro) */}
            {!busqueda.trim() && paginas.length > 1 && (
              <div className="mt-8 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={() => irAPagina(paginaSegura - 1)}
                  disabled={paginaSegura === 0}
                  aria-label="Página anterior"
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#9b7a46]/50 text-lg text-[#8a6528] transition hover:bg-[#8a6528] hover:text-[#f4eddd] disabled:opacity-30"
                >
                  ‹
                </button>
                <span className="font-display text-[11px] uppercase tracking-[0.25em] text-[#6b5638]">
                  Página {paginaSegura + 1} de {paginas.length}
                  <span className="mx-2 text-[#9b7a46]">·</span>
                  {paginas[paginaSegura]?.nombre}
                </span>
                <button
                  type="button"
                  onClick={() => irAPagina(paginaSegura + 1)}
                  disabled={paginaSegura === paginas.length - 1}
                  aria-label="Página siguiente"
                  className="grid h-9 w-9 place-items-center rounded-full border border-[#9b7a46]/50 text-lg text-[#8a6528] transition hover:bg-[#8a6528] hover:text-[#f4eddd] disabled:opacity-30"
                >
                  ›
                </button>
              </div>
            )}

            {/* Pie del menú con espacio para mesa/fecha */}
            <div className="mt-14">
              <div className="separador-ornado mx-auto w-56">
                <span className="h-px flex-1 bg-[#9b7a46]/50" />
                <span className="diamante" />
                <span className="h-px flex-1 bg-[#9b7a46]/50" />
              </div>
              <p className="font-display mt-5 text-center text-[12px] italic text-[#6b5638]">
                Consulta al personal por alérgenos, opciones vegetarianas y sugerencias del chef.
              </p>
              <div className="mt-8 flex items-end justify-between gap-6 text-[10px] uppercase tracking-[0.2em] text-[#9b7a46]">
                <span className="border-b border-[#9b7a46]/40 pb-1">Mesa {numeroMesa || '____'}</span>
                <span className="font-display text-base italic normal-case tracking-normal text-[#8a6528]">
                  Sabores
                </span>
                <span className="border-b border-[#9b7a46]/40 pb-1">{new Date().getFullYear()}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-4xl p-4">
          <div className="borde-dorado overflow-hidden rounded-3xl bg-nocturno text-crema shadow-2xl">
            <div className="flex items-center justify-between border-b border-ambar/20 px-5 py-3.5">
              <span className="flex items-center gap-2 text-sm font-bold">
                <ShoppingBag size={17} className="text-ambar" />
                {items.reduce((s, i) => s + i.cantidad, 0)} {items.length === 1 ? 'producto' : 'productos'}
              </span>
              <span className="text-xl font-extrabold text-ambar">S/ {total.toFixed(2)}</span>
            </div>
            <div className="flex flex-wrap gap-2 px-5 py-3">
              {items.map((item) => (
                <button
                  key={item.productoId}
                  type="button"
                  onClick={() => quitar(item.productoId)}
                  className="flex items-center gap-1.5 rounded-full bg-crema/10 px-3 py-1.5 text-xs font-medium hover:bg-crema/20"
                >
                  <span className="font-extrabold text-ambar">{item.cantidad}×</span>
                  {item.nombre}
                  <span className="text-crema/40">−</span>
                </button>
              ))}
            </div>
            <div className="px-5 pb-5">
              <button
                type="button"
                onClick={enviarPedido}
                disabled={enviando}
                className="w-full rounded-xl bg-ambar py-3.5 text-sm font-extrabold text-nocturno transition hover:bg-amber-300 disabled:opacity-50"
              >
                {enviando ? 'Enviando...' : `Enviar pedido · S/ ${total.toFixed(2)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {boleta && <Boleta pedido={boleta} onCerrar={() => setBoleta(null)} />}

      {!ocupada && !cargando && (
        <AsistenteVirtual
          tokenMesa={token}
          onAgregar={(producto) => agregar(producto as Producto)}
        />
      )}
    </main>
  );
}

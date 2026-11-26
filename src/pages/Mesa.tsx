
import {
  AlertTriangle,
  CheckCircle2,
  Leaf,
  Lock,
  RefreshCw,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EstadoBadge } from '@/components/EstadoBadge';
import {
  ApiError,
  api,
  guardarSesion,
  leerSesion,
} from '@/lib/api';
import { urlDeImagen } from '@/lib/cloudinary';
import type { Categoria, Pedido, Producto } from '@/lib/types';
import { usePolling } from '@/lib/usePolling';

interface ItemCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  cantidad: number;
}

const iconos: Record<string, string> = {
  Entradas: '🥗',
  'Platos principales': '🍽️',
  Postres: '🍰',
  Bebidas: '🥤',
};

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
  const [categoriaActiva, setCategoriaActiva] = useState<number | 'todas'>('todas');
  const [busqueda, setBusqueda] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [mesa, categorias, historial] = await Promise.all([
        api.getMesa(token),
        api.getCarta(),
        api.pedidosDeMesa(token),
      ]);
      setNumeroMesa(mesa.numero);
      setCarta(categorias);
      setPedidos(historial);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setOcupada(true);
      } else {
        setError(err instanceof Error ? err.message : 'No se pudo cargar la carta');
      }
    } finally {
      setCargando(false);
    }
  }, [token]);

  const iniciar = useCallback(async () => {
    setCargando(true);
    setOcupada(false);
    setError('');
    try {
      const guardada = leerSesion(token);
      const respuesta = await api.abrirSesion(token, guardada ?? undefined);
      guardarSesion(token, respuesta.sesionToken);
      setSesion(respuesta.sesionToken);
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
  }, [token, cargar]);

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
      .filter((c) => categoriaActiva === 'todas' || c.id === categoriaActiva)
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
      await cargar();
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
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg ring-1 ring-slate-200">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100">
            <Lock size={30} className="text-amber-700" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Mesa {numeroMesa || 'ocupada'}</h1>
          <p className="mt-3 text-slate-600">
            Esta mesa ya fue tomada por otro comensal. Para evitar pedidos duplicados, solo se
            permite una sesión activa por QR.
          </p>
          <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
            Si eres tú, abre el enlace desde el mismo celular con el que escanearon el QR. Si el
            comensal terminó, pide al personal que libere la mesa.
          </p>
          <button
            type="button"
            onClick={iniciar}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 font-semibold text-white hover:bg-slate-700"
          >
            <RefreshCw size={16} /> Reintentar
          </button>
          <Link to="/" className="mt-4 block text-sm text-slate-500 hover:text-slate-900">
            Volver al inicio
          </Link>
        </div>
      </main>
    );
  }

  if (cargando) {
    return <div className="grid min-h-screen place-items-center text-slate-500">Abriendo mesa...</div>;
  }

  return (
    <main className="min-h-screen bg-slate-50 pb-36">
      <header className="bg-slate-900 px-5 py-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-300">Restaurante Sabores</p>
            <h1 className="text-2xl font-bold">Mesa {numeroMesa || '...'}</h1>
            <p className="mt-1 text-sm text-slate-300">
              Explora la carta, consulta los ingredientes y envía tu pedido.
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-300">
            <Lock size={12} /> Tu sesión está activa
          </span>
        </div>
      </header>

      {error && (
        <div className="mx-5 mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}

      {confirmado !== null && (
        <div className="mx-5 mt-4 flex items-start gap-2 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p>
            <strong>¡Pedido #{confirmado} enviado!</strong> Pasa a caja a pagar. Tu comanda llegará a
            la cocina en cuanto se registre el pago.
          </p>
        </div>
      )}

      <section className="mx-auto max-w-4xl px-5 pt-6">
        <div className="sticky top-0 z-10 -mx-5 bg-slate-50/95 px-5 py-3 backdrop-blur">
          <div className="relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar plato o ingrediente..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoriaActiva('todas')}
              className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
                categoriaActiva === 'todas'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200'
              }`}
            >
              Todos
            </button>
            {carta.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoriaActiva(c.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
                  categoriaActiva === c.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                {c.nombre}
              </button>
            ))}
          </div>
        </div>

        {categoriasVisibles.length === 0 && (
          <p className="py-10 text-center text-slate-500">No encontramos platos con esa búsqueda.</p>
        )}

        {categoriasVisibles.map((categoria) => (
          <div key={categoria.id} className="mb-9 mt-4">
            <div className="mb-3 flex items-center gap-2">
              <span className="text-2xl">{iconos[categoria.nombre] ?? '🍴'}</span>
              <h2 className="text-xl font-bold">{categoria.nombre}</h2>
              <span className="text-sm text-slate-400">({categoria.productos.length})</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {categoria.productos.map((producto) => {
                const enCarrito = carrito[producto.id]?.cantidad ?? 0;
                return (
                <article
                  key={producto.id}
                  className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition ${
                    producto.disponible
                      ? 'ring-slate-200 hover:shadow-md'
                      : 'opacity-70 ring-slate-200'
                  }`}
                >
                  <div className="relative">
                    {urlDeImagen(producto.imagenUrl) ? (
                      <img
                        src={urlDeImagen(producto.imagenUrl)!}
                        alt={producto.nombre}
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-28 w-full place-items-center bg-gradient-to-br from-amber-50 to-slate-100 text-4xl">
                        {iconos[categoria.nombre] ?? '🍽️'}
                      </div>
                    )}
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide shadow-sm ${
                        producto.disponible
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-700/90 text-white'
                      }`}
                    >
                      {producto.disponible ? 'Disponible' : 'Agotado'}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-bold leading-tight text-slate-900">
                        {producto.nombre}
                      </h3>
                      <span className="shrink-0 rounded-lg bg-amber-50 px-2.5 py-1 text-base font-extrabold text-amber-700">
                        S/ {producto.precio}
                      </span>
                    </div>

                    {producto.descripcion && (
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {producto.descripcion}
                      </p>
                    )}

                    {producto.ingredientes && (
                      <div className="mt-3 rounded-xl bg-emerald-50/70 p-3 ring-1 ring-emerald-100">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                          <Leaf size={13} /> Ingredientes
                        </p>
                        <p className="mt-1.5 text-xs leading-relaxed text-emerald-900/80">
                          {producto.ingredientes}
                        </p>
                      </div>
                    )}

                    {producto.alergenos && (
                      <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-xs font-medium text-amber-800">
                        <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                        <span><strong>Alérgenos:</strong> {producto.alergenos}</span>
                      </p>
                    )}

                    <div className="mt-auto pt-4">
                      {producto.disponible ? (
                        enCarrito === 0 ? (
                          <button
                            type="button"
                            onClick={() => agregar(producto)}
                            className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
                          >
                            + Agregar al pedido
                          </button>
                        ) : (
                          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 p-1.5 text-white">
                            <button
                              type="button"
                              onClick={() => quitar(producto.id)}
                              className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-lg font-bold hover:bg-white/20"
                              aria-label={`Quitar una unidad de ${producto.nombre}`}
                            >
                              −
                            </button>
                            <span className="text-sm font-semibold">
                              {enCarrito} en el pedido
                            </span>
                            <button
                              type="button"
                              onClick={() => agregar(producto)}
                              className="grid h-8 w-8 place-items-center rounded-lg bg-amber-400 text-lg font-bold text-slate-900 hover:bg-amber-300"
                              aria-label={`Agregar una unidad de ${producto.nombre}`}
                            >
                              +
                            </button>
                          </div>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full cursor-not-allowed rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-400"
                        >
                          No disponible
                        </button>
                      )}
                    </div>
                  </div>
                </article>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {pedidos.length > 0 && (
        <section className="mx-auto max-w-4xl px-5 pb-8">
          <h2 className="mb-3 text-lg font-bold">Tus pedidos</h2>
          <div className="space-y-3">
            {pedidos.map((pedido) => (
              <article key={pedido.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Pedido #{pedido.id}</span>
                  <EstadoBadge estado={pedido.estado} />
                </div>
                <ul className="mt-2 text-sm text-slate-600">
                  {pedido.items.map((item) => (
                    <li key={item.id}>
                      {item.cantidad} × {item.productoNombre}
                    </li>
                  ))}
                </ul>
                {pedido.estado === 'pendiente_pago' && (
                  <p className="mt-2 text-xs font-medium text-amber-700">
                    ⚠️ Falta pagar en caja. Aún no llega a cocina.
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 mx-auto max-w-4xl p-4">
          <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-2xl">
            <div className="mb-3 flex items-center justify-between text-sm text-slate-300">
              <span className="flex items-center gap-2">
                <ShoppingBag size={15} /> {items.reduce((s, i) => s + i.cantidad, 0)} productos
              </span>
              <span>Total: S/ {total.toFixed(2)}</span>
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {items.map((item) => (
                <button
                  key={item.productoId}
                  type="button"
                  onClick={() => quitar(item.productoId)}
                  className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/20"
                >
                  − {item.nombre} ({item.cantidad})
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={enviarPedido}
              disabled={enviando}
              className="w-full rounded-xl bg-amber-400 py-3 font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-50"
            >
              {enviando ? 'Enviando...' : 'Enviar pedido'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

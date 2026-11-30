import { Check, ChevronDown, ChevronUp, Clock, ConciergeBell, RefreshCw, UtensilsCrossed } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { EmptyState, LiveBadge, PanelHeader } from '@/components/PanelHeader';
import { api } from '@/lib/api';
import type { MesaConQR, Pedido } from '@/lib/types';
import { usePolling } from '@/lib/usePolling';

function MozoScreen() {
  const [cocinaAbierta, setCocinaAbierta] = useState(false);
  const [comandas, setComandas] = useState<Pedido[]>([]);
  const [mesas, setMesas] = useState<MesaConQR[]>([]);
  const [cargando, setCargando] = useState(true);
  const [entregando, setEntregando] = useState<number | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      const [pedidos, listaMesas] = await Promise.all([api.pedidosCocina(), api.todosLosQR()]);
      setComandas(pedidos);
      setMesas(listaMesas);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el salón');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  usePolling(() => void cargar(), 3000);

  async function entregar(pedido: Pedido) {
    setEntregando(pedido.id);
    setError('');
    try {
      await api.cambiarEstado(pedido.id, 'entregado');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar la entrega');
    } finally {
      setEntregando(null);
    }
  }

  async function liberar(token: string) {
    setError('');
    try {
      await api.liberarMesa(token);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo liberar la mesa');
    }
  }

  const listas = comandas.filter((p) => p.estado === 'listo');
  const enCurso = comandas.filter((p) => p.estado !== 'listo');
  const ocupadas = mesas.filter((m) => m.bloqueada);

  return (
    <main className="textura-nocturna grano min-h-screen text-crema">
      <PanelHeader
        titulo="Salón · Mozo"
        icono={<ConciergeBell size={22} />}
        color="amber"
        otro={<LiveBadge texto="En vivo" />}
      />

      <section className="mx-auto max-w-6xl px-5 py-8">
        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl bg-red-500/10 p-3 text-sm font-medium text-red-300 ring-1 ring-red-500/30">
            <span>⚠️</span> {error}
          </div>
        )}

        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="borde-dorado rounded-2xl bg-carbon/70 p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-widest text-crema/40">Listas para servir</p>
            <p className="mt-1 text-3xl font-extrabold text-emerald-400">{listas.length}</p>
          </div>
          <div className="borde-dorado rounded-2xl bg-carbon/70 p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-widest text-crema/40">En preparación</p>
            <p className="mt-1 text-3xl font-extrabold text-orange-400">{enCurso.length}</p>
          </div>
          <div className="borde-dorado rounded-2xl bg-carbon/70 p-5 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-widest text-crema/40">Mesas ocupadas</p>
            <p className="mt-1 text-3xl font-extrabold text-crema">{ocupadas.length}</p>
          </div>
        </div>

        <h2 className="mb-4 text-2xl font-extrabold tracking-tight text-crema">
          Comandas listas <span className="text-slate-400">({listas.length})</span>
        </h2>

        {cargando ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-60 animate-pulse rounded-3xl bg-crema/5 ring-1 ring-ambar/10" />
            ))}
          </div>
        ) : listas.length === 0 ? (
          <EmptyState
            emoji="🍽️"
            titulo="Nada para servir"
            texto="Cuando cocina marque un plato como listo aparecerá aquí para que lo lleves a la mesa."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {listas.map((pedido) => (
              <article
                key={pedido.id}
                className="flex flex-col overflow-hidden borde-dorado rounded-3xl bg-carbon/70 shadow-sm"
              >
                <div className="flex items-center justify-between bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 py-4 text-white">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-ambar/20 text-sm font-extrabold text-ambar">
                      #{pedido.id}
                    </div>
                    <div>
                      <p className="text-sm font-bold">Pedido #{pedido.id}</p>
                      <p className="flex items-center gap-1 text-xs text-emerald-50">
                        <Clock size={11} /> Mesa {pedido.mesaNumero}
                      </p>
                    </div>
                  </div>
                  <UtensilsCrossed size={20} className="text-emerald-100" />
                </div>

                <ul className="flex-1 space-y-2 px-5 py-5">
                  {pedido.items.map((item) => (
                    <li key={item.id} className="flex gap-3 text-sm">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ambar/15 text-xs font-extrabold text-ambar">
                        {item.cantidad}
                      </span>
                      <span className="pt-0.5 font-semibold text-crema">{item.productoNombre}</span>
                    </li>
                  ))}
                </ul>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    disabled={entregando === pedido.id}
                    onClick={() => entregar(pedido)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
                  >
                    {entregando === pedido.id ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                    ) : (
                      <Check size={16} />
                    )}
                    {entregando === pedido.id ? 'Entregando...' : 'Marcar entregado'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {enCurso.length > 0 && (
          <section className="mt-10">
            <button
              type="button"
              onClick={() => setCocinaAbierta((v) => !v)}
              className="mb-4 flex items-center gap-2 text-xl font-extrabold tracking-tight text-crema"
            >
              En cocina <span className="text-slate-400">({enCurso.length})</span>
              {cocinaAbierta ? <ChevronUp size={18} className="text-ambar" /> : <ChevronDown size={18} className="text-ambar" />}
            </button>
            {cocinaAbierta && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {enCurso.map((pedido) => (
                <div
                  key={pedido.id}
                  className="borde-dorado flex items-center justify-between rounded-2xl bg-carbon/70 px-4 py-3 shadow-sm"
                >
                  <div>
                    <p className="text-sm font-bold">Pedido #{pedido.id} · Mesa {pedido.mesaNumero}</p>
                    <p className="text-xs capitalize text-crema/50">{pedido.estado.replace(/_/g, ' ')}</p>
                  </div>
                  <span className="rounded-full bg-orange-400/15 px-2.5 py-1 text-[10px] font-bold uppercase text-orange-300 ring-1 ring-orange-400/25">
                    En cocina
                  </span>
                </div>
              ))}
            </div>
            )}
          </section>
        )}

        {ocupadas.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-xl font-extrabold tracking-tight text-crema">
              Mesas ocupadas <span className="text-slate-400">({ocupadas.length})</span>
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {ocupadas.map((mesa) => (
                <div
                  key={mesa.id}
                  className="borde-dorado flex items-center justify-between rounded-2xl bg-carbon/70 px-4 py-3 shadow-sm"
                >
                  <div>
                    <p className="text-sm font-bold">Mesa {mesa.numero}</p>
                    <p className="text-xs text-amber-600">Ocupada</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => liberar(mesa.token)}
                    className="flex items-center gap-1.5 rounded-lg bg-ambar/10 px-2.5 py-1.5 text-xs font-bold text-ambar hover:bg-ambar/20"
                  >
                    <RefreshCw size={13} /> Liberar
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}

export function Mozos() {
  return (
    <AuthGuard roles={['mozo', 'admin']}>
      <MozoScreen />
    </AuthGuard>
  );
}

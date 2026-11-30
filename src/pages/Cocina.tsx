
import { Check, ChefHat, Clock, Flame } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { GestionCocina } from '@/components/GestionCocina';
import { HistorialMesa } from '@/components/HistorialMesa';
import { EmptyState, LiveBadge, PanelHeader } from '@/components/PanelHeader';
import { api } from '@/lib/api';
import type { EstadoPedido, Pedido } from '@/lib/types';
import { usePolling } from '@/lib/usePolling';

type EstadoCocina = 'recibido' | 'en_preparacion' | 'listo';

// Cocina termina en "listo". Entregar al comensal es responsabilidad del mozo.
const siguiente: Partial<Record<EstadoPedido, EstadoCocina>> = {
  recibido: 'en_preparacion',
  en_preparacion: 'listo',
};

const boton: Partial<Record<EstadoPedido, string>> = {
  recibido: 'Empezar preparación',
  en_preparacion: 'Marcar listo',
};

const estadoVisual: Record<string, { etiqueta: string; clase: string }> = {
  recibido: { etiqueta: 'Nuevo', clase: 'bg-sky-400/15 text-sky-300 ring-sky-400/30' },
  en_preparacion: { etiqueta: 'Preparando', clase: 'bg-orange-400/15 text-orange-300 ring-orange-400/30' },
  listo: { etiqueta: 'Listo', clase: 'bg-emerald-400/15 text-emerald-300 ring-emerald-400/30' },
};

function CocinaScreen() {
  const [gestionAbierta, setGestionAbierta] = useState(false);
  const [comandas, setComandas] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState<number | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setComandas(await api.pedidosCocina());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la cocina');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Las comandas pagadas aparecen solas en menos de 3 segundos.
  usePolling(() => void cargar(), 3000);

  async function avanzar(pedido: Pedido) {
    const estado = siguiente[pedido.estado];
    if (!estado) return;
    setActualizando(pedido.id);
    try {
      const actualizado = await api.cambiarEstado(pedido.id, estado);
      setComandas((prev) =>
        prev.map((p) => (p.id === actualizado.id ? actualizado : p)).filter((p) => p.estado !== 'entregado'),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el pedido');
    } finally {
      setActualizando(null);
    }
  }

  return (
    <main className="textura-nocturna grano min-h-screen text-crema">
      <PanelHeader
        titulo="Cocina"
        icono={<ChefHat size={22} />}
        color="emerald"
        otro={<LiveBadge texto="En vivo" />}
      />

      <section className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-6">
          <h2 className="font-display text-2xl font-bold tracking-tight text-crema">Comandas activas</h2>
          <p className="mt-1 text-sm text-crema/50">
            {comandas.length} {comandas.length === 1 ? 'comanda' : 'comandas'} · Aparecen apenas caja registra el pago.
          </p>
          <button
            type="button"
            onClick={() => setGestionAbierta((v) => !v)}
            className="mt-3 rounded-full border border-ambar/30 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-ambar transition hover:bg-ambar/10"
          >
            {gestionAbierta ? 'Ocultar gestión de carta' : 'Gestionar carta (precios / agotados)'}
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl bg-red-500/10 p-3 text-sm font-medium text-red-300 ring-1 ring-red-500/30">
            <span>⚠️</span> {error}
          </div>
        )}

        {cargando ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-3xl bg-crema/5 ring-1 ring-ambar/10" />
            ))}
          </div>
        ) : comandas.length === 0 ? (
          <EmptyState
            emoji="🍳"
            titulo="Sin comandas por ahora"
            texto="Las comandas pagadas aparecerán aquí automáticamente en menos de 3 segundos."
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {comandas.map((pedido) => {
              const visual = estadoVisual[pedido.estado];
              return (
                <article
                  key={pedido.id}
                  className="borde-dorado flex flex-col overflow-hidden rounded-3xl bg-carbon/70 shadow-sm transition hover:bg-carbon"
                >
                  <div className="flex items-center justify-between border-b border-ambar/15 bg-ambar/5 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-xl bg-ambar/15 text-sm font-extrabold text-ambar">
                        #{pedido.id}
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold">Pedido #{pedido.id}</p>
                        <p className="flex items-center gap-1 text-xs text-crema/50">
                          <Clock size={11} /> Mesa {pedido.mesaNumero}
                        </p>
                      </div>
                    </div>
                    {visual && (
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ${visual.clase}`}>
                        {visual.etiqueta}
                      </span>
                    )}
                  </div>

                  <ul className="flex-1 space-y-2.5 px-5 py-5">
                    {pedido.items.map((item) => (
                      <li key={item.id} className="flex gap-3 text-sm">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-ambar/15 text-xs font-extrabold text-ambar">
                          {item.cantidad}
                        </span>
                        <span className="pt-0.5">
                          <span className="font-semibold text-crema/85">{item.productoNombre}</span>
                          {item.notas && (
                            <span className="mt-1 block rounded-lg bg-ambar/10 px-2 py-1 text-xs font-medium text-ambar/90">
                              📝 {item.notas}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="px-5 pb-5">
                    {boton[pedido.estado] ? (
                      <button
                        type="button"
                        disabled={actualizando === pedido.id}
                        onClick={() => avanzar(pedido)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {actualizando === pedido.id ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                        ) : (
                          <Flame size={16} />
                        )}
                        {boton[pedido.estado]}
                      </button>
                    ) : (
                      <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-400/10 py-3 text-sm font-bold text-emerald-300 ring-1 ring-emerald-400/25">
                        <Check size={16} /> Listo · El mozo lo entrega
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {gestionAbierta && <GestionCocina />}

        <HistorialMesa />
      </section>
    </main>
  );
}

export function Cocina() {
  return (
    <AuthGuard roles={['cocina', 'admin']}>
      <CocinaScreen />
    </AuthGuard>
  );
}

import { Banknote, Check, CreditCard, Landmark, Smartphone, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { Boleta } from '@/components/Boleta';
import { FormularioTarjeta, type DatosTarjeta } from '@/components/FormularioTarjeta';
import { EmptyState, LiveBadge, PanelHeader } from '@/components/PanelHeader';
import { api } from '@/lib/api';
import type { MetodoPago, Pedido } from '@/lib/types';
import { usePolling } from '@/lib/usePolling';

const VITE_MP_PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY as string | undefined;

const metodos: Array<{
  id: MetodoPago;
  etiqueta: string;
  icono: typeof Banknote;
  color: string;
  referencia?: boolean;
}> = [
  { id: 'efectivo', etiqueta: 'Efectivo', icono: Banknote, color: 'bg-emerald-600 hover:bg-emerald-700' },
  { id: 'yape', etiqueta: 'Yape', icono: Smartphone, color: 'bg-violet-600 hover:bg-violet-700', referencia: true },
  { id: 'plin', etiqueta: 'Plin', icono: Smartphone, color: 'bg-indigo-600 hover:bg-indigo-700', referencia: true },
  { id: 'transferencia', etiqueta: 'Transferencia', icono: Landmark, color: 'bg-sky-600 hover:bg-sky-700', referencia: true },
  { id: 'tarjeta', etiqueta: 'Tarjeta', icono: CreditCard, color: 'bg-slate-600 hover:bg-slate-700' },
];

interface Seleccion {
  metodo: MetodoPago;
  referencia: string;
  datosTarjeta: DatosTarjeta | null;
}

function CajaScreen() {
  const [pendientes, setPendientes] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [cobrando, setCobrando] = useState<number | null>(null);
  // Una selección por pedido: evita que elegir un método en uno resalte los demás.
  const [selecciones, setSelecciones] = useState<Record<number, Seleccion>>({});
  const [confirmando, setConfirmando] = useState<number | null>(null);
  const [boleta, setBoleta] = useState<Pedido | null>(null);
  const [borrando, setBorrando] = useState<Pedido | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setPendientes(await api.pedidosPendientes());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar la cola de cobro');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  usePolling(() => void cargar(), 3000);

  function seleccionDe(pedidoId: number): Seleccion | undefined {
    return selecciones[pedidoId];
  }

  function elegir(pedidoId: number, metodo: MetodoPago) {
    setError('');
    setSelecciones((prev) => {
      const actual = prev[pedidoId];
      const necesitaRef = metodos.find((m) => m.id === metodo)?.referencia;
      const necesitaTarjeta = metodo === 'tarjeta' && VITE_MP_PUBLIC_KEY;

      // Si ya está elegido y tiene lo necesario, pasamos a la confirmación.
      if (actual?.metodo === metodo) {
        if (necesitaRef && !actual.referencia.trim()) {
          setError('Ingresa la referencia de la operación.');
          return prev;
        }
        if (necesitaTarjeta && !actual.datosTarjeta) {
          setError('Primero prepara la tarjeta con Mercado Pago.');
          return prev;
        }
        setConfirmando(pedidoId);
        return prev;
      }

      return {
        ...prev,
        [pedidoId]: {
          metodo,
          referencia: actual?.referencia ?? '',
          datosTarjeta: metodo === 'tarjeta' ? (actual?.datosTarjeta ?? null) : null,
        },
      };
    });
  }

  function actualizarSeleccion(pedidoId: number, cambios: Partial<Seleccion>) {
    setSelecciones((prev) => ({
      ...prev,
      [pedidoId]: { ...(prev[pedidoId] ?? { metodo: 'efectivo', referencia: '', datosTarjeta: null }), ...cambios },
    }));
  }

  async function confirmarPago() {
    if (confirmando === null) return;
    const pedido = pendientes.find((p) => p.id === confirmando);
    const sel = seleccionDe(confirmando);
    if (!pedido || !sel) return;

    setCobrando(pedido.id);
    setError('');
    try {
      const cobrado = await api.pagar(
        pedido.id,
        sel.metodo,
        sel.referencia.trim() || undefined,
        sel.metodo === 'tarjeta' ? (sel.datosTarjeta ?? undefined) : undefined,
      );
      setBoleta(cobrado);
      setSelecciones((prev) => {
        const copia = { ...prev };
        delete copia[pedido.id];
        return copia;
      });
      setConfirmando(null);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago');
    } finally {
      setCobrando(null);
    }
  }

  async function borrarPedido() {
    if (!borrando) return;
    setCobrando(borrando.id);
    setError('');
    try {
      await api.eliminarPedido(borrando.id);
      setBorrando(null);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo borrar el pedido');
    } finally {
      setCobrando(null);
    }
  }

  const pedidoConfirmar = pendientes.find((p) => p.id === confirmando);
  const selConfirmar = confirmando !== null ? seleccionDe(confirmando) : undefined;
  const totalCobrar = pendientes.reduce((suma, p) => suma + Number(p.total), 0);

  return (
    <main className="textura-nocturna grano min-h-screen text-crema">
      <PanelHeader titulo="Caja" icono={<Banknote size={22} />} />

      <section className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-crema">Pedidos por cobrar</h2>
            <p className="mt-1 text-sm text-crema/50">
              {pendientes.length} {pendientes.length === 1 ? 'pedido esperando' : 'pedidos esperando'} pago
              {pendientes.length > 0 && ` · Total S/ ${totalCobrar.toFixed(2)}`}
            </p>
          </div>
          <LiveBadge texto="Actualización automática" />
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl bg-red-500/10 p-3 text-sm font-medium text-red-300 ring-1 ring-red-500/30">
            <span>⚠️</span> {error}
          </div>
        )}

        {cargando ? (
          <div className="grid gap-5 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-3xl bg-crema/5 ring-1 ring-ambar/10" />
            ))}
          </div>
        ) : pendientes.length === 0 ? (
          <EmptyState
            emoji="✅"
            titulo="Todo al día"
            texto="No hay pedidos pendientes. Cuando un comensal envíe su pedido aparecerá aquí automáticamente."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {pendientes.map((pedido) => {
              const sel = seleccionDe(pedido.id);
              const necesitaRef = sel && metodos.find((m) => m.id === sel.metodo)?.referencia;
              const necesitaTarjeta = sel?.metodo === 'tarjeta' && VITE_MP_PUBLIC_KEY;
              return (
                <article
                  key={pedido.id}
                  className="borde-dorado overflow-hidden rounded-3xl bg-carbon/70 shadow-sm transition hover:bg-carbon"
                >
                  <div className="flex items-center justify-between border-b border-ambar/15 bg-ambar/5 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center rounded-xl bg-ambar/15 text-sm font-extrabold text-ambar">
                        #{pedido.id}
                      </div>
                      <div>
                        <p className="font-display text-sm font-bold">Pedido #{pedido.id}</p>
                        <p className="text-xs text-crema/50">Mesa {pedido.mesaNumero}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase tracking-widest text-crema/40">Total</p>
                      <p className="text-2xl font-extrabold text-ambar">S/ {pedido.total}</p>
                    </div>
                  </div>

                  <div className="px-5 py-4">
                    <ul className="space-y-2">
                      {pedido.items.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-3 text-sm">
                          <span className="flex items-center gap-2 text-crema/80">
                            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ambar/15 text-xs font-bold text-ambar">
                              {item.cantidad}
                            </span>
                            {item.productoNombre}
                          </span>
                          <span className="font-semibold text-crema">S/ {item.precioUnitario}</span>
                        </li>
                      ))}
                    </ul>

                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-ambar/10 p-2.5 text-xs font-medium text-ambar/90 ring-1 ring-ambar/20">
                      <span>⚠️</span> La comanda no llega a cocina hasta registrar el pago.
                    </p>

                    {necesitaTarjeta && (
                      <FormularioTarjeta
                        onToken={(datos) => {
                          actualizarSeleccion(pedido.id, { datosTarjeta: datos });
                          if (datos) setError('');
                        }}
                      />
                    )}

                    {necesitaRef && (
                      <div className="mt-3">
                        <input
                          value={sel?.referencia ?? ''}
                          onChange={(e) => actualizarSeleccion(pedido.id, { referencia: e.target.value })}
                          placeholder="Nº de operación / referencia"
                          className="w-full rounded-xl border border-ambar/25 bg-nocturno px-3 py-2 text-xs text-crema outline-none placeholder:text-crema/30 focus:border-ambar"
                        />
                        <p className="mt-1 text-[10px] text-ambar/70">
                          Referencia de {metodos.find((m) => m.id === sel?.metodo)?.etiqueta}.
                        </p>
                      </div>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                      {metodos.map((metodo) => {
                        const Icono = metodo.icono;
                        const activo = sel?.metodo === metodo.id;
                        return (
                          <button
                            key={metodo.id}
                            type="button"
                            disabled={cobrando === pedido.id}
                            onClick={() => elegir(pedido.id, metodo.id)}
                            className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-xs font-bold text-white transition disabled:opacity-50 ${
                              activo
                                ? 'ring-2 ring-ambar ring-offset-2 ring-offset-carbon ' + metodo.color
                                : metodo.color
                            }`}
                          >
                            {cobrando === pedido.id ? (
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            ) : (
                              <Icono size={18} />
                            )}
                            {activo ? 'Seleccionado' : metodo.etiqueta}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-3 flex gap-2">
                      {sel && (
                        <button
                          type="button"
                          onClick={() => setConfirmando(pedido.id)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ambar py-2.5 text-sm font-extrabold text-nocturno hover:bg-amber-300"
                        >
                          <Check size={16} /> Confirmar pago
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBorrando(pedido)}
                        className="flex items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-bold text-red-300 hover:bg-red-500/20"
                      >
                        <Trash2 size={16} /> Borrar
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Confirmación antes de cobrar */}
      {pedidoConfirmar && selConfirmar && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="borde-dorado w-full max-w-sm rounded-3xl bg-carbon p-7 text-crema shadow-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-ambar">Confirmar cobro</p>
            <h3 className="font-display mt-3 text-2xl font-bold">Pedido #{pedidoConfirmar.id}</h3>
            <p className="mt-1 text-sm text-crema/50">Mesa {pedidoConfirmar.mesaNumero}</p>

            <div className="mt-5 space-y-2 rounded-2xl bg-nocturno/60 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-crema/50">Método de pago</span>
                <span className="font-bold text-ambar">
                  {metodos.find((m) => m.id === selConfirmar.metodo)?.etiqueta}
                </span>
              </div>
              {selConfirmar.referencia && (
                <div className="flex justify-between gap-3">
                  <span className="text-crema/50">Referencia</span>
                  <span className="break-all text-right font-semibold">{selConfirmar.referencia}</span>
                </div>
              )}
              {selConfirmar.datosTarjeta && (
                <div className="flex justify-between">
                  <span className="text-crema/50">Tarjeta</span>
                  <span className="font-semibold">Tokenizada ✅</span>
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-ambar/20 pt-3 text-base">
                <span className="font-bold">Total a cobrar</span>
                <span className="font-extrabold text-ambar">S/ {Number(pedidoConfirmar.total).toFixed(2)}</span>
              </div>
            </div>

            <p className="mt-4 text-xs text-crema/50">
              Al confirmar se registrará el pago y aparecerá la boleta.
            </p>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmando(null)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-crema/10 py-3 text-sm font-bold text-crema hover:bg-crema/20"
              >
                <X size={16} /> Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarPago}
                disabled={cobrando !== null}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ambar py-3 text-sm font-extrabold text-nocturno disabled:opacity-50"
              >
                {cobrando !== null ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-nocturno/30 border-t-nocturno" />
                ) : (
                  <Check size={16} />
                )}
                {cobrando !== null ? 'Cobrando...' : 'Sí, cobrar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmación de borrado */}
      {borrando && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="borde-dorado w-full max-w-sm rounded-3xl bg-carbon p-7 text-crema shadow-2xl">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-red-300">Eliminar pedido</p>
            <h3 className="font-display mt-3 text-2xl font-bold">¿Borrar pedido #{borrando.id}?</h3>
            <p className="mt-2 text-sm text-crema/55">
              Mesa {borrando.mesaNumero} · Total S/ {Number(borrando.total).toFixed(2)}.
              Esta acción no se puede deshacer y tampoco deja boleta.
            </p>
            <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setBorrando(null)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-crema/10 py-3 text-sm font-bold text-crema hover:bg-crema/20"
              >
                <X size={16} /> Cancelar
              </button>
              <button
                type="button"
                onClick={borrarPedido}
                disabled={cobrando !== null}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-3 text-sm font-extrabold text-white disabled:opacity-50"
              >
                <Trash2 size={16} /> Sí, borrar
              </button>
            </div>
          </div>
        </div>
      )}

      {boleta && <Boleta pedido={boleta} onCerrar={() => setBoleta(null)} />}
    </main>
  );
}

export function Caja() {
  return (
    <AuthGuard roles={['cajero', 'admin']}>
      <CajaScreen />
    </AuthGuard>
  );
}

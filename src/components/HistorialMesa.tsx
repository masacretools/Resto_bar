import { useCallback, useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Download, History, Receipt } from 'lucide-react';
import { Boleta } from '@/components/Boleta';
import { EstadoBadge } from '@/components/EstadoBadge';
import { descargarBoleta } from '@/lib/boleta';
import { api } from '@/lib/api';
import type { MesaConQR, Pedido } from '@/lib/types';

/** Historial de pedidos de cada mesa, para cocina, mozo y administración. */
export function HistorialMesa() {
  const [mesas, setMesas] = useState<MesaConQR[]>([]);
  const [seleccion, setSeleccion] = useState('');
  const [historial, setHistorial] = useState<Pedido[]>([]);
  const [numeroMesa, setNumeroMesa] = useState('');
  const [cargando, setCargando] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [boleta, setBoleta] = useState<Pedido | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .todosLosQR()
      .then((lista) => {
        setMesas(lista);
        setSeleccion((actual) => actual || lista[0]?.token || '');
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'No se pudieron cargar las mesas'),
      );
  }, []);

  const cargar = useCallback(async (token: string) => {
    if (!token) return;
    setCargando(true);
    setError('');
    try {
      const datos = await api.historialMesa(token);
      setHistorial(datos.pedidos);
      setNumeroMesa(datos.mesa);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el historial');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    if (seleccion) void cargar(seleccion);
  }, [seleccion, cargar]);

  return (
    <section className="borde-dorado mt-10 rounded-3xl bg-carbon/60 p-6">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="flex w-full items-center justify-between gap-4 text-left"
      >
        <span>
          <span className="font-display flex items-center gap-2 text-2xl font-bold text-crema">
            <History size={20} className="text-ambar" /> Historial de mesas
          </span>
          <span className="mt-1 block text-sm text-crema/50">
            Pedidos de cada mesa, incluidos los entregados. Boleta y descarga disponibles.
          </span>
        </span>
        {abierto ? <ChevronUp size={20} className="text-ambar" /> : <ChevronDown size={20} className="text-ambar" />}
      </button>

      {abierto && (
        <div className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <p className="text-sm font-bold text-crema">Mesa {numeroMesa || '—'}</p>
            <select
              value={seleccion}
              onChange={(e) => setSeleccion(e.target.value)}
              className="rounded-xl border border-ambar/25 bg-nocturno px-4 py-2.5 text-sm text-crema outline-none focus:border-ambar"
            >
              {mesas.map((m) => (
                <option key={m.id} value={m.token}>
                  Mesa {m.numero}
                </option>
              ))}
            </select>
          </div>

          {error && <p className="mt-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

          {cargando ? (
            <p className="mt-6 text-sm text-crema/50">Cargando historial...</p>
          ) : historial.length === 0 ? (
            <p className="font-display mt-6 rounded-2xl border border-dashed border-ambar/20 py-10 text-center text-sm italic text-crema/50">
              La mesa {numeroMesa || 'seleccionada'} aún no tiene pedidos registrados.
            </p>
          ) : (
            <div className="mt-6 space-y-3">
              {historial.map((pedido) => (
                <article
                  key={pedido.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-nocturno/60 p-4 ring-1 ring-ambar/15"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display grid h-9 w-9 place-items-center rounded-lg bg-ambar/15 text-xs font-bold text-ambar">
                      #{pedido.id}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-crema">
                        {pedido.items.map((i) => `${i.cantidad}× ${i.productoNombre}`).join(', ')}
                      </p>
                      <p className="text-xs text-crema/45">
                        {new Date(pedido.creadoEn).toLocaleString('es-PE')} · S/ {pedido.total}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <EstadoBadge estado={pedido.estado} />
                    {pedido.pago && (
                      <>
                        <button
                          type="button"
                          onClick={() => setBoleta(pedido)}
                          className="flex items-center gap-1.5 rounded-lg bg-ambar/10 px-2.5 py-1.5 text-xs font-bold text-ambar hover:bg-ambar/20"
                        >
                          <Receipt size={13} /> Ver boleta
                        </button>
                        <button
                          type="button"
                          onClick={() => descargarBoleta(pedido)}
                          className="flex items-center gap-1.5 rounded-lg bg-crema/10 px-2.5 py-1.5 text-xs font-bold text-crema/80 hover:bg-crema/20"
                        >
                          <Download size={13} /> Descargar
                        </button>
                      </>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {boleta && <Boleta pedido={boleta} onCerrar={() => setBoleta(null)} />}
    </section>
  );
}

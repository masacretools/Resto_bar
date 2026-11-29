import { useCallback, useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { api } from '@/lib/api';
import { EstadoBadge } from '@/components/EstadoBadge';
import type { MesaConQR, Pedido } from '@/lib/types';

/** Historial de pedidos de cada mesa, para cocina y administración. */
export function HistorialMesa() {
  const [mesas, setMesas] = useState<MesaConQR[]>([]);
  const [seleccion, setSeleccion] = useState('');
  const [historial, setHistorial] = useState<Pedido[]>([]);
  const [numeroMesa, setNumeroMesa] = useState('');
  const [cargando, setCargando] = useState(false);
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display flex items-center gap-2 text-2xl font-bold text-crema">
            <History size={20} className="text-ambar" /> Historial de mesas
          </h2>
          <p className="mt-1 text-sm text-crema/50">
            Pedidos realizados en cada mesa, incluidos los ya entregados.
          </p>
        </div>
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
              <EstadoBadge estado={pedido.estado} />
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

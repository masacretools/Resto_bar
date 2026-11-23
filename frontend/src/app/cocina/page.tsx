'use client';

import { Check, ChefHat, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { api, auth } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import type { EstadoPedido, Pedido } from '@/lib/types';

type EstadoCocina = 'recibido' | 'en_preparacion' | 'listo' | 'entregado';

const siguiente: Partial<Record<EstadoPedido, EstadoCocina>> = {
  recibido: 'en_preparacion',
  en_preparacion: 'listo',
  listo: 'entregado',
};

const boton: Partial<Record<EstadoPedido, string>> = {
  recibido: 'Empezar preparación',
  en_preparacion: 'Marcar listo',
  listo: 'Marcar entregado',
};

function Cocina() {
  const router = useRouter();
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
    const socket = getSocket();
    socket.emit('suscribir:cocina');

    const alLlegar = (pedido: Pedido) => {
      setComandas((prev) => [pedido, ...prev.filter((p) => p.id !== pedido.id)]);
    };
    const alActualizar = (pedido: Pedido) => {
      setComandas((prev) =>
        prev.map((p) => (p.id === pedido.id ? pedido : p)).filter((p) => p.estado !== 'entregado'),
      );
    };

    socket.on('comanda:nueva', alLlegar);
    socket.on('pedido:actualizado', alActualizar);
    return () => {
      socket.off('comanda:nueva', alLlegar);
      socket.off('pedido:actualizado', alActualizar);
    };
  }, [cargar]);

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

  function salir() {
    auth.salir();
    router.replace('/login');
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="flex items-center justify-between bg-slate-900 px-6 py-5 text-white">
        <div className="flex items-center gap-3">
          <ChefHat size={28} className="text-amber-300" />
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-300">Restaurante Sabores</p>
            <h1 className="text-2xl font-bold">Cocina</h1>
          </div>
        </div>
        <button
          type="button"
          onClick={salir}
          className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
        >
          <LogOut size={16} /> Salir
        </button>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6">
          <h2 className="text-xl font-bold">Comandas activas</h2>
          <p className="text-sm text-slate-500">
            Aparecen aquí en cuanto caja registra el pago.
          </p>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {cargando ? (
          <p className="text-slate-500">Cargando...</p>
        ) : comandas.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-slate-200">
            <p className="text-4xl">🍳</p>
            <p className="mt-3 font-semibold">Sin comandas por ahora</p>
            <p className="mt-1 text-sm text-slate-500">Las comandas pagadas aparecerán en vivo aquí.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {comandas.map((pedido) => (
              <article
                key={pedido.id}
                className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Pedido #{pedido.id}</h3>
                    <p className="text-sm font-medium text-slate-500">Mesa {pedido.mesaNumero}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize">
                    {pedido.estado.replace(/_/g, ' ')}
                  </span>
                </div>

                <ul className="my-4 flex-1 space-y-2">
                  {pedido.items.map((item) => (
                    <li key={item.id} className="flex gap-2 text-sm">
                      <span className="font-bold text-slate-900">{item.cantidad}×</span>
                      <span>
                        {item.productoNombre}
                        {item.notas && <span className="block text-xs text-amber-700">{item.notas}</span>}
                      </span>
                    </li>
                  ))}
                </ul>

                {boton[pedido.estado] ? (
                  <button
                    type="button"
                    disabled={actualizando === pedido.id}
                    onClick={() => avanzar(pedido)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                  >
                    <Check size={16} /> {boton[pedido.estado]}
                  </button>
                ) : (
                  <div className="rounded-xl bg-emerald-50 py-2.5 text-center text-sm font-semibold text-emerald-700">
                    Listo para servir
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function CocinaPage() {
  return (
    <AuthGuard roles={['cocina', 'admin']}>
      <Cocina />
    </AuthGuard>
  );
}

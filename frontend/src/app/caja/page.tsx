'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { api, auth } from '@/lib/api';
import { getSocket } from '@/lib/socket';
import type { Pedido } from '@/lib/types';

const metodos = ['efectivo', 'tarjeta', 'transferencia'] as const;

function Caja() {
  const router = useRouter();
  const [pendientes, setPendientes] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [cobrando, setCobrando] = useState<number | null>(null);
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
    const socket = getSocket();
    socket.emit('suscribir:caja');
    socket.on('pedido:actualizado', cargar);
    return () => {
      socket.off('pedido:actualizado', cargar);
    };
  }, [cargar]);

  async function cobrar(pedido: Pedido, metodo: (typeof metodos)[number]) {
    setCobrando(pedido.id);
    setError('');
    try {
      await api.pagar(pedido.id, metodo);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar el pago');
    } finally {
      setCobrando(null);
    }
  }

  function salir() {
    auth.salir();
    router.replace('/login');
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between bg-slate-900 px-6 py-5 text-white">
        <div>
          <p className="text-xs uppercase tracking-widest text-amber-300">Restaurante Sabores</p>
          <h1 className="text-2xl font-bold">Caja</h1>
        </div>
        <button
          type="button"
          onClick={salir}
          className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
        >
          <LogOut size={16} /> Salir
        </button>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Pedidos por cobrar</h2>
            <p className="text-sm text-slate-500">
              {pendientes.length} {pendientes.length === 1 ? 'pedido' : 'pedidos'} esperando pago
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800">
            En vivo
          </span>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {cargando ? (
          <p className="text-slate-500">Cargando...</p>
        ) : pendientes.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm ring-1 ring-slate-200">
            <p className="text-4xl">✅</p>
            <p className="mt-3 font-semibold">No hay pedidos pendientes</p>
            <p className="mt-1 text-sm text-slate-500">
              Cuando un comensal envíe su pedido aparecerá aquí automáticamente.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pendientes.map((pedido) => (
              <article key={pedido.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Pedido #{pedido.id}</h3>
                    <p className="text-sm text-slate-500">Mesa {pedido.mesaNumero}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Total</p>
                    <p className="text-xl font-bold">S/ {pedido.total}</p>
                  </div>
                </div>

                <ul className="mt-4 space-y-1 border-y border-slate-100 py-3 text-sm">
                  {pedido.items.map((item) => (
                    <li key={item.id} className="flex justify-between">
                      <span>
                        {item.cantidad} × {item.productoNombre}
                      </span>
                      <span className="text-slate-500">S/ {item.precioUnitario}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-3 text-xs font-medium text-amber-700">
                  ⚠️ La comanda no llega a cocina hasta registrar el pago.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {metodos.map((metodo) => (
                    <button
                      key={metodo}
                      type="button"
                      disabled={cobrando === pedido.id}
                      onClick={() => cobrar(pedido, metodo)}
                      className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold capitalize text-white hover:bg-slate-700 disabled:opacity-50"
                    >
                      {cobrando === pedido.id ? 'Cobrando...' : `Cobrar ${metodo}`}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function CajaPage() {
  return (
    <AuthGuard roles={['cajero', 'admin']}>
      <Caja />
    </AuthGuard>
  );
}

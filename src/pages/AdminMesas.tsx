
import { ArrowLeft, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { api } from '@/lib/api';
import type { MesaConQR } from '@/lib/types';

function AdministrarMesas() {
  const [mesas, setMesas] = useState<MesaConQR[]>([]);
  const [cargando, setCargando] = useState(true);
  const [numero, setNumero] = useState('');
  const [dominio, setDominio] = useState(
    () => localStorage.getItem('qr_dominio') ?? 'https://resto-bar-38sw.vercel.app',
  );
  const [creando, setCreando] = useState(false);
  const [liberando, setLiberando] = useState<string | null>(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setMesas(await api.todosLosQR(dominio || undefined));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las mesas');
    } finally {
      setCargando(false);
    }
  }, [dominio]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function cambiarDominio(valor: string) {
    setDominio(valor);
    localStorage.setItem('qr_dominio', valor);
  }

  async function liberar(mesa: MesaConQR) {
    setLiberando(mesa.token);
    setError('');
    try {
      await api.liberarMesa(mesa.token);
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo liberar la mesa');
    } finally {
      setLiberando(null);
    }
  }

  async function crear(event: React.FormEvent) {
    event.preventDefault();
    if (!numero.trim()) return;
    setCreando(true);
    setError('');
    try {
      await api.crearMesa(numero.trim());
      setNumero('');
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear la mesa');
    } finally {
      setCreando(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 px-6 py-5 text-white no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-300">Restaurante Sabores</p>
            <h1 className="text-2xl font-bold">QR de mesas</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/caja"
              className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
            >
              Ir a caja
            </Link>
            <Link
              to="/cocina"
              className="rounded-lg bg-white/10 px-3 py-2 text-sm hover:bg-white/20"
            >
              Ir a cocina
            </Link>
            <Link
              to="/admin/productos"
              className="rounded-lg bg-amber-400 px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300"
            >
              Productos e imágenes
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-amber-400 px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-amber-300"
            >
              <Printer size={16} /> Imprimir QRs
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 no-print">
          <div>
            <h2 className="text-xl font-bold">Mesas ({mesas.length})</h2>
            <p className="text-sm text-slate-500">
              Muestra este QR al comensal o imprímelo y ponlo en la mesa.
            </p>
          </div>

          <form onSubmit={crear} className="flex items-end gap-2">
            <div>
              <label htmlFor="numero" className="block text-xs font-medium text-slate-600">
                Nueva mesa
              </label>
              <input
                id="numero"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="Ej. 11"
                className="mt-1 rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={creando}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {creando ? 'Creando...' : 'Crear'}
            </button>
          </form>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {cargando ? (
          <p className="text-slate-500">Cargando QRs...</p>
        ) : (
          <div id="imprimir-qr" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {mesas.map((mesa) => (
              <article
                key={mesa.id}
                className="rounded-2xl bg-white p-5 text-center shadow-sm ring-1 ring-slate-200"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold">Mesa {mesa.numero}</h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      mesa.bloqueada
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {mesa.bloqueada ? 'Ocupada' : 'Libre'}
                  </span>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={mesa.qr}
                  alt={`QR de la mesa ${mesa.numero}`}
                  className="mx-auto my-4 h-40 w-40"
                />
                <p className="break-all text-[10px] leading-tight text-slate-400 no-print">
                  {mesa.url}
                </p>
                <button
                  type="button"
                  onClick={() => liberar(mesa)}
                  disabled={!mesa.bloqueada || liberando === mesa.token}
                  className="mt-3 w-full rounded-lg bg-slate-100 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40 no-print"
                >
                  {liberando === mesa.token ? 'Liberando...' : 'Liberar mesa'}
                </button>
              </article>
            ))}
          </div>
        )}

        <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 no-print">
          <label htmlFor="dominio" className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <ArrowLeft size={14} /> Dominio para los QR
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Los QRs apuntan aquí. Usa el dominio de Vercel (nunca <code>localhost</code>) para que se
            puedan escanear desde el celular.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              id="dominio"
              value={dominio}
              onChange={(e) => cambiarDominio(e.target.value)}
              placeholder="https://tu-app.vercel.app"
              className="min-w-[280px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
            <button
              type="button"
              onClick={() => cargar()}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
            >
              Regenerar QRs
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

export function AdminMesas() {
  return (
    <AuthGuard roles={['admin']}>
      <AdministrarMesas />
    </AuthGuard>
  );
}

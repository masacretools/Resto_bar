
import { ChefHat, CreditCard, Globe, Plus, Printer, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';
import { AuthGuard } from '@/components/AuthGuard';
import { HistorialMesa } from '@/components/HistorialMesa';
import { PanelHeader } from '@/components/PanelHeader';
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
    <main className="textura-nocturna grano min-h-screen text-crema">
      <div className="no-print">
        <PanelHeader
          titulo="QR de mesas"
          icono={<QrCode size={22} />}
          otro={
            <>
              <Link to="/caja" className="hidden items-center gap-2 rounded-lg bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 hover:bg-ambar/10 hover:text-ambar sm:flex">
                <CreditCard size={15} /> Caja
              </Link>
              <Link to="/cocina" className="hidden items-center gap-2 rounded-lg bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 hover:bg-ambar/10 hover:text-ambar sm:flex">
                <ChefHat size={15} /> Cocina
              </Link>
              <Link to="/salon" className="hidden items-center gap-2 rounded-lg bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 hover:bg-ambar/10 hover:text-ambar sm:flex">
                <QrCode size={15} /> Salón
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-2 rounded-lg bg-amber-400 px-3 py-2 text-sm font-bold text-slate-900 hover:bg-amber-300"
              >
                <Printer size={16} /> Imprimir
              </button>
            </>
          }
        />
      </div>

      <section className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 no-print">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-crema">
              Mesas <span className="text-crema/40">({mesas.length})</span>
            </h2>
            <p className="mt-1 text-sm text-crema/50">
              Muestra el QR al comensal o imprímelo y ponlo en la mesa.
            </p>
          </div>

          <form onSubmit={crear} className="flex items-end gap-2">
            <div>
              <label htmlFor="numero" className="block text-xs font-bold uppercase tracking-wide text-crema/45">
                Nueva mesa
              </label>
              <input
                id="numero"
                value={numero}
                onChange={(e) => setNumero(e.target.value)}
                placeholder="Ej. 11"
                className="mt-1 rounded-xl border border-ambar/25 bg-carbon px-3 py-2.5 text-sm text-crema outline-none placeholder:text-crema/30 focus:border-ambar"
              />
            </div>
            <button
              type="submit"
              disabled={creando}
              className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700 disabled:opacity-50"
            >
              <Plus size={16} /> {creando ? 'Creando...' : 'Crear'}
            </button>
          </form>
        </div>

        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {cargando ? (
          <p className="text-crema/50">Cargando QRs...</p>
        ) : (
          <div id="imprimir-qr" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {mesas.map((mesa) => (
              <article
                key={mesa.id}
                className="borde-dorado overflow-hidden rounded-3xl bg-carbon/70 text-center shadow-sm"
              >
                <div className="flex items-center justify-between border-b border-ambar/15 bg-ambar/5 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <QrCode size={16} className="text-ambar" />
                    <h3 className="font-extrabold">Mesa {mesa.numero}</h3>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
                      mesa.bloqueada
                        ? 'bg-amber-400 text-amber-950'
                        : 'bg-emerald-400 text-emerald-950'
                    }`}
                  >
                    {mesa.bloqueada ? 'Ocupada' : 'Libre'}
                  </span>
                </div>
                <div className="px-5 py-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mesa.qr}
                    alt={`QR de la mesa ${mesa.numero}`}
                    className="mx-auto h-44 w-44 rounded-xl bg-white p-1"
                  />
                  <p className="mt-3 break-all text-[10px] leading-tight text-crema/35 no-print">
                    {mesa.url}
                  </p>
                  <button
                    type="button"
                    onClick={() => liberar(mesa)}
                    disabled={!mesa.bloqueada || liberando === mesa.token}
                    className="mt-3 w-full rounded-xl bg-crema/5 py-2 text-xs font-bold text-crema/70 hover:bg-ambar/10 hover:text-ambar disabled:cursor-not-allowed disabled:opacity-40 no-print"
                  >
                    {liberando === mesa.token ? 'Liberando...' : 'Liberar mesa'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="borde-dorado mt-8 rounded-3xl bg-carbon/70 p-5 shadow-sm no-print">
          <label htmlFor="dominio" className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Globe size={16} className="text-amber-600" /> Dominio para los QR
          </label>
          <p className="mt-1 text-xs text-crema/50">
            Los QRs apuntan aquí. Usa el dominio de Vercel (nunca <code>localhost</code>) para que se
            puedan escanear desde el celular.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              id="dominio"
              value={dominio}
              onChange={(e) => cambiarDominio(e.target.value)}
              placeholder="https://tu-app.vercel.app"
              className="min-w-[280px] flex-1 rounded-lg border border-ambar/25 bg-nocturno px-3 py-2 text-sm text-crema outline-none focus:border-ambar"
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

        <HistorialMesa />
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

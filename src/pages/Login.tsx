
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { ArrowLeft, ChefHat, ConciergeBell, CreditCard, QrCode } from 'lucide-react';
import { api, auth } from '@/lib/api';
import type { Rol } from '@/lib/types';

const cuentas = [
  { rol: 'Cajero', email: 'caja@restaurante.com', icono: CreditCard, color: 'bg-emerald-50 text-emerald-700' },
  { rol: 'Cocina', email: 'cocina@restaurante.com', icono: ChefHat, color: 'bg-orange-50 text-orange-700' },
  { rol: 'Admin', email: 'admin@restaurante.com', icono: QrCode, color: 'bg-sky-50 text-sky-700' },
  { rol: 'Mozo', email: 'mozo@restaurante.com', icono: ConciergeBell, color: 'bg-violet-50 text-violet-700' },
];

function destino(rol: Rol): string {
  if (rol === 'cocina') return '/cocina';
  if (rol === 'mozo') return '/salon';
  if (rol === 'admin') return '/admin/mesas';
  return '/caja';
}

export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('caja@restaurante.com');
  const [password, setPassword] = useState('123456');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setCargando(true);
    try {
      const { token, usuario } = await api.login(email, password);
      auth.guardar(token);
      navigate(destino(usuario.rol), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="textura-nocturna grano flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white"
        >
          <ArrowLeft size={16} /> Volver al inicio
        </Link>

        <div className="overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/10">
          <div className="bg-gradient-to-r from-slate-900 to-slate-800 px-7 py-7 text-white">
            <div className="flex items-center gap-2 text-amber-300">
              <ChefHat size={24} />
              <span className="text-sm font-bold uppercase tracking-widest">Sabores</span>
            </div>
            <h1 className="mt-4 text-3xl font-extrabold">Acceso del personal</h1>
            <p className="mt-1 text-sm text-slate-300">Ingresa con tu cuenta según tu rol.</p>
          </div>

          <div className="px-7 py-7">
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500" htmlFor="email">
                  Correo
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-200"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-slate-500" htmlFor="password">
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-200"
                  required
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700 ring-1 ring-red-200">
                  ⚠️ {error}
                </p>
              )}

              <button
                type="submit"
                disabled={cargando}
                className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300 disabled:opacity-50"
              >
                {cargando ? 'Ingresando...' : 'Ingresar al sistema'}
              </button>
            </form>

            <div className="mt-7 border-t border-slate-200 pt-5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Accesos rápidos
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {cuentas.map((c) => {
                  const Icono = c.icono;
                  return (
                    <button
                      key={c.email}
                      type="button"
                      onClick={() => {
                        setEmail(c.email);
                        setPassword('123456');
                      }}
                      className={`flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 text-xs font-bold transition hover:brightness-95 ${c.color}`}
                    >
                      <Icono size={18} /> {c.rol}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-center text-xs text-slate-400">Contraseña para todas: 123456</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

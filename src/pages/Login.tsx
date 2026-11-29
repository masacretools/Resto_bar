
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
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-crema/60 hover:text-ambar"
        >
          <ArrowLeft size={16} /> Volver al inicio
        </Link>

        <div className="borde-dorado overflow-hidden rounded-3xl bg-carbon/80 shadow-2xl">
          <div className="border-b border-ambar/15 bg-gradient-to-r from-nocturno to-carbon px-7 py-7 text-crema">
            <div className="flex items-center gap-2 text-ambar">
              <ChefHat size={24} />
              <span className="text-sm font-bold uppercase tracking-widest">Sabores</span>
            </div>
            <h1 className="font-display mt-4 text-3xl font-bold">Acceso del personal</h1>
            <p className="mt-1 text-sm text-crema/60">Ingresa con tu cuenta según tu rol.</p>
          </div>

          <div className="px-7 py-7">
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-crema/50" htmlFor="email">
                  Correo
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-ambar/25 bg-nocturno px-3.5 py-2.5 text-sm text-crema caret-ambar outline-none transition placeholder:text-crema/30 focus:border-ambar focus:ring-2 focus:ring-ambar/15"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-crema/50" htmlFor="password">
                  Contraseña
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-ambar/25 bg-nocturno px-3.5 py-2.5 text-sm text-crema caret-ambar outline-none transition placeholder:text-crema/30 focus:border-ambar focus:ring-2 focus:ring-ambar/15"
                  required
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-500/10 p-3 text-sm font-medium text-red-300 ring-1 ring-red-500/30">
                  ⚠️ {error}
                </p>
              )}

              <button
                type="submit"
                disabled={cargando}
                className="w-full rounded-xl bg-ambar py-3 text-sm font-extrabold text-nocturno transition hover:bg-amber-300 disabled:opacity-50"
              >
                {cargando ? 'Ingresando...' : 'Ingresar al sistema'}
              </button>
            </form>

            <div className="mt-7 border-t border-ambar/15 pt-5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-crema/40">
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
              <p className="mt-3 text-center text-xs text-crema/40">Contraseña para todas: 123456</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

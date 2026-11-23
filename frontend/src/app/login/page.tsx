'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, auth } from '@/lib/api';
import type { Rol } from '@/lib/types';

const cuentas = [
  { rol: 'Cajero', email: 'caja@restaurante.com' },
  { rol: 'Cocina', email: 'cocina@restaurante.com' },
  { rol: 'Admin', email: 'admin@restaurante.com' },
];

function destino(rol: Rol): string {
  if (rol === 'cocina') return '/cocina';
  if (rol === 'admin') return '/admin/mesas';
  return '/caja';
}

export default function LoginPage() {
  const router = useRouter();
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
      router.replace(destino(usuario.rol));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión');
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <h1 className="text-2xl font-bold">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-slate-500">Acceso para cajero, cocina y administrador.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium" htmlFor="email">
              Correo
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium" htmlFor="password">
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-slate-900"
              required
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}

          <button
            type="submit"
            disabled={cargando}
            className="w-full rounded-lg bg-slate-900 py-2.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="text-xs font-semibold uppercase text-slate-400">Cuentas de prueba</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {cuentas.map((c) => (
              <button
                key={c.email}
                type="button"
                onClick={() => {
                  setEmail(c.email);
                  setPassword('123456');
                }}
                className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                {c.rol}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-400">Contraseña: 123456</p>
        </div>
      </div>
    </main>
  );
}

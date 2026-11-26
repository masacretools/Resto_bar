import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '@/lib/api';
import type { Rol } from '@/lib/types';

function rolDelToken(token: string): Rol | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const relleno = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(relleno)) as { rol?: Rol };
    return payload.rol ?? null;
  } catch {
    return null;
  }
}

export function AuthGuard({ roles, children }: { roles?: Rol[]; children: React.ReactNode }) {
  const navigate = useNavigate();
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const token = auth.leer();
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    const rol = rolDelToken(token);
    if (!rol || (roles && !roles.includes(rol))) {
      auth.salir();
      navigate('/login', { replace: true });
      return;
    }
    setListo(true);
  }, [roles, navigate]);

  if (!listo) {
    return <div className="grid min-h-screen place-items-center text-slate-500">Cargando...</div>;
  }

  return <>{children}</>;
}

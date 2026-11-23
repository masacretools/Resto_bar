'use client';

import { ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';

export function DemoMesaButton() {
  const router = useRouter();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function abrir() {
    setCargando(true);
    setError('');
    try {
      const mesa = await api.mesaDemo();
      router.push(`/mesa/${mesa.token}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abrir la mesa de ejemplo');
      setCargando(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={abrir}
        disabled={cargando}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3 font-semibold text-slate-900 transition hover:bg-amber-300 disabled:opacity-50"
      >
        {cargando ? 'Abriendo...' : 'Probar la carta'}
        <ArrowRight size={17} />
      </button>
      {error && <p className="mt-2 text-center text-xs text-red-300">{error}</p>}
    </div>
  );
}

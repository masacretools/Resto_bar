import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '@/lib/api';

export function DemoMesaButton({ oscuro = false }: { oscuro?: boolean }) {
  const navigate = useNavigate();
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');

  async function abrir() {
    setCargando(true);
    setError('');
    try {
      const mesa = await api.mesaDemo();
      navigate(`/mesa/${mesa.token}`);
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
        className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-bold transition disabled:opacity-50 ${
          oscuro
            ? 'bg-nocturno text-ambar hover:bg-carbon'
            : 'bg-ambar text-nocturno hover:bg-amber-300'
        }`}
      >
        {cargando ? 'Abriendo...' : 'Probar la carta'}
        <ArrowRight size={17} />
      </button>
      {error && <p className="mt-2 text-center text-xs text-red-400">{error}</p>}
    </div>
  );
}

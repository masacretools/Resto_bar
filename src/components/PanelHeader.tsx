import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChefHat, LogOut } from 'lucide-react';
import { auth } from '@/lib/api';

/** Cabecera común para caja, cocina, mozo y administración (tono nocturno). */
export function PanelHeader({
  titulo,
  icono,
  color = 'amber',
  otro,
}: {
  titulo: string;
  icono: ReactNode;
  color?: 'amber' | 'emerald' | 'sky' | 'violet';
  otro?: ReactNode;
}) {
  const navigate = useNavigate();
  const tonos = {
    amber: 'from-ambar/25 to-ambar/5 text-ambar ring-ambar/30',
    emerald: 'from-emerald-500/25 to-emerald-500/5 text-emerald-300 ring-emerald-400/30',
    sky: 'from-sky-500/25 to-sky-500/5 text-sky-300 ring-sky-400/30',
    violet: 'from-violet-500/25 to-violet-500/5 text-violet-300 ring-violet-400/30',
  }[color];

  function salir() {
    auth.salir();
    navigate('/login', { replace: true });
  }

  return (
    <header className="borde-dorado sticky top-0 z-20 border-b border-ambar/15 bg-nocturno/95 text-crema backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br shadow-lg ring-1 ${tonos}`}>
            {icono}
          </div>
          <div>
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-ambar/70">
              <ChefHat size={11} /> Restaurante Sabores
            </p>
            <h1 className="font-display text-xl font-bold leading-tight sm:text-2xl">{titulo}</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {otro}
          <button
            type="button"
            onClick={salir}
            className="flex items-center gap-2 rounded-lg border border-crema/15 bg-crema/5 px-3 py-2 text-sm font-medium text-crema/80 transition hover:border-ambar/40 hover:bg-ambar/10 hover:text-ambar"
          >
            <LogOut size={16} /> <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/** Pastilla con punto animado para indicar actualización en vivo. */
export function LiveBadge({ texto = 'En vivo' }: { texto?: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/10 px-3 py-1.5 text-xs font-bold text-emerald-300 ring-1 ring-emerald-400/25">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      {texto}
    </span>
  );
}

/** Estado vacío consistente. */
export function EmptyState({ emoji, titulo, texto }: { emoji: string; titulo: string; texto: string }) {
  return (
    <div className="borde-dorado rounded-3xl border border-dashed border-ambar/20 bg-carbon/50 px-6 py-16 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-ambar/10 text-4xl">
        {emoji}
      </div>
      <p className="font-display mt-5 text-xl font-bold text-crema">{titulo}</p>
      <p className="mx-auto mt-2 max-w-sm text-sm text-crema/50">{texto}</p>
    </div>
  );
}

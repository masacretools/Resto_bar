import type { EstadoPedido } from '@/lib/types';

const estilos: Record<EstadoPedido, string> = {
  pendiente_pago: 'bg-amber-100 text-amber-800',
  pagado: 'bg-sky-100 text-sky-800',
  recibido: 'bg-indigo-100 text-indigo-800',
  en_preparacion: 'bg-orange-100 text-orange-800',
  listo: 'bg-emerald-100 text-emerald-800',
  entregado: 'bg-slate-200 text-slate-700',
};

const etiquetas: Record<EstadoPedido, string> = {
  pendiente_pago: 'Pendiente de pago',
  pagado: 'Pagado',
  recibido: 'Recibido en cocina',
  en_preparacion: 'En preparación',
  listo: 'Listo para servir',
  entregado: 'Entregado',
};

export function EstadoBadge({ estado }: { estado: EstadoPedido }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${estilos[estado]}`}>
      {etiquetas[estado]}
    </span>
  );
}

import { CheckCircle2, Clock, Receipt, Sparkles } from 'lucide-react';
import type { MetodoPago, Pedido } from '@/lib/types';

const etiquetasPago: Record<MetodoPago, string> = {
  efectivo: 'Efectivo',
  yape: 'Yape',
  plin: 'Plin',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
};

const estados: Record<string, { texto: string; clase: string }> = {
  pendiente_pago: { texto: 'Pendiente de pago', clase: 'bg-amber-100 text-amber-800' },
  pagado: { texto: 'Pagado', clase: 'bg-sky-100 text-sky-800' },
  recibido: { texto: 'En cocina', clase: 'bg-indigo-100 text-indigo-800' },
  en_preparacion: { texto: 'Preparando', clase: 'bg-orange-100 text-orange-800' },
  listo: { texto: 'Listo para servir', clase: 'bg-emerald-100 text-emerald-800' },
  entregado: { texto: 'Entregado', clase: 'bg-slate-200 text-slate-700' },
};

/** Pedido de la sesión actual, integrado arriba de la carta como un ticket atractivo. */
export function PedidoActual({
  pedido,
  onVerBoleta,
}: {
  pedido: Pedido;
  onVerBoleta: (pedido: Pedido) => void;
}) {
  const estado = estados[pedido.estado] ?? estados.pendiente_pago;
  const pagado = pedido.pago !== null && pedido.pago !== undefined;

  return (
    <section className="mx-auto mt-4 max-w-5xl px-5">
      <div className="borde-dorado relative overflow-hidden rounded-2xl bg-[#f6f0e3] text-[#2b2319] shadow-lg">
        {/* Franja decorativa */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#9b7a46]/25 bg-[#9b7a46]/10 px-5 py-3">
          <div className="flex items-center gap-2">
            <Receipt size={17} className="text-[#8a6528]" />
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#8a6528]">
              Tu pedido
            </p>
            <span className="font-display text-lg font-bold">#{pedido.id}</span>
          </div>
          <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${estado.clase}`}>
            {estado.texto}
          </span>
        </div>

        <div className="grid gap-5 px-5 py-5 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            {/* Items en formato comanda */}
            <ul className="space-y-2">
              {pedido.items.map((item) => (
                <li key={item.id} className="flex items-baseline gap-2">
                  <span className="font-display grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[#8a6528] text-[11px] font-bold text-[#f6f0e3]">
                    {item.cantidad}
                  </span>
                  <span className="font-display text-[15px] font-semibold">{item.productoNombre}</span>
                  {item.notas && (
                    <span className="text-[10px] italic text-[#6b5638]">({item.notas})</span>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dotted border-[#9b7a46]/40 pt-3">
              <div className="flex items-center gap-2">
                {pagado ? (
                  <CheckCircle2 size={15} className="text-emerald-600" />
                ) : (
                  <Clock size={15} className="text-amber-600" />
                )}
                <span className="text-xs font-semibold">
                  {pedido.pago
                    ? `Pagado con ${etiquetasPago[pedido.pago.metodo]}`
                    : 'Falta pagar en caja'}
                </span>
              </div>
              {pedido.pago?.transaccionId && (
                <span className="text-[10px] text-[#6b5638]">
                  Nº operación: {pedido.pago.transaccionId}
                </span>
              )}
            </div>

            {estado.texto === 'Listo para servir' && (
              <p className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800">
                <Sparkles size={14} /> ¡Tu plato está listo! El mozo te lo traerá.
              </p>
            )}
          </div>

          <div className="flex flex-col items-end gap-3">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#9b7a46]">Total</p>
              <p className="font-display text-3xl font-bold text-[#8a6528]">
                S/ {Number(pedido.total).toFixed(2)}
              </p>
            </div>
            {pagado && (
              <button
                type="button"
                onClick={() => onVerBoleta(pedido)}
                className="flex items-center gap-2 rounded-full border border-[#8a6528]/50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-[#8a6528] transition hover:bg-[#8a6528] hover:text-[#f6f0e3]"
              >
                <Receipt size={14} /> Ver boleta
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

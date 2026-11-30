import { Download, Printer, X } from 'lucide-react';
import { descargarBoleta } from '@/lib/boleta';
import type { MetodoPago, Pedido } from '@/lib/types';

const etiquetas: Record<MetodoPago, string> = {
  efectivo: 'Efectivo',
  yape: 'Yape',
  plin: 'Plin',
  transferencia: 'Transferencia',
  tarjeta: 'Tarjeta',
};

const fecha = (valor: string) =>
  new Date(valor).toLocaleString('es-PE', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/** Boleta de cobro imprimible, estilo recibo de restobar. */
export function Boleta({ pedido, onCerrar }: { pedido: Pedido; onCerrar: () => void }) {
  const metodo = pedido.pago?.metodo;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-3 flex items-center justify-between no-print">
          <span className="text-sm font-bold text-crema">Boleta de pago</span>
          <button
            type="button"
            onClick={onCerrar}
            className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-crema hover:bg-white/20"
            aria-label="Cerrar boleta"
          >
            <X size={16} />
          </button>
        </div>

        <div
          id="boleta"
          className="mx-auto max-w-[320px] bg-white px-6 py-7 font-mono text-[12px] text-slate-900 shadow-2xl"
          style={{ borderRadius: '2px' }}
        >
          <div className="text-center">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em]">Restaurante Sabores</p>
            <p className="mt-1 text-[10px] tracking-widest text-slate-500">Cocina & Bar</p>
            <div className="my-3 border-t border-dashed border-slate-400" />
            <p className="text-sm font-bold">BOLETA DE PAGO</p>
            <p className="mt-1 text-[11px]">Pedido #{pedido.id} · Mesa {pedido.mesaNumero}</p>
            <p className="text-[10px] text-slate-500">{fecha(pedido.pago?.registradoEn ?? pedido.creadoEn)}</p>
          </div>

          <div className="my-3 border-t border-dashed border-slate-400" />

          <ul className="space-y-1.5">
            {pedido.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-2">
                <span>
                  {item.cantidad}× {item.productoNombre}
                </span>
                <span className="shrink-0">
                  S/ {(Number(item.precioUnitario) * item.cantidad).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          <div className="my-3 border-t border-dashed border-slate-400" />

          <div className="flex justify-between text-sm font-bold">
            <span>TOTAL</span>
            <span>S/ {Number(pedido.total).toFixed(2)}</span>
          </div>

          <div className="mt-4 rounded border border-slate-300 bg-slate-50 px-3 py-2">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">Método de pago</p>
            <p className="mt-0.5 text-sm font-bold uppercase">{metodo ? etiquetas[metodo] : '—'}</p>
            {pedido.pago?.transaccionId && (
              <p className="mt-1 break-all text-[10px] text-slate-500">
                Nº operación: {pedido.pago.transaccionId}
              </p>
            )}
            {pedido.pagadoEn && (
              <p className="mt-1 text-[10px] text-slate-500">Pagado: {fecha(pedido.pagadoEn)}</p>
            )}
          </div>

          <div className="my-4 border-t border-dashed border-slate-400" />
          <p className="text-center text-[10px] text-slate-500">
            Gracias por su visita · Sabores
          </p>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ambar py-2.5 text-sm font-bold text-nocturno"
          >
            <Printer size={16} /> Imprimir boleta
          </button>
          <button
            type="button"
            onClick={() => descargarBoleta(pedido)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-ambar/40 bg-ambar/10 py-2.5 text-sm font-bold text-ambar"
          >
            <Download size={16} /> Descargar boleta
          </button>
          <button
            type="button"
            onClick={onCerrar}
            className="w-full rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-crema"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

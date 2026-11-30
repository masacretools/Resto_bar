import { CreditCard, QrCode, ScanLine, Smartphone } from 'lucide-react';
import type { MesaConQR } from '@/lib/types';

const pasos = [
  { icono: QrCode, titulo: 'Escanea', texto: 'Un QR en tu mesa. Sin esperar, sin filas.' },
  { icono: Smartphone, titulo: 'Explora', texto: 'Carta con ingredientes y alérgenos al detalle.' },
  { icono: CreditCard, titulo: 'Paga y disfruta', texto: 'Cobras en caja y tu comanda llega a cocina.' },
];

/** Tarjeta de mesa/imagen imprimible con el QR y las instrucciones para el comensal. */
export function TarjetaQR({
  mesa,
  liberando,
  onLiberar,
  className = '',
}: {
  mesa: MesaConQR;
  liberando: boolean;
  onLiberar: () => void;
  className?: string;
}) {
  return (
    <article className={`overflow-hidden rounded-2xl bg-[#f6f0e3] text-[#2b2319] shadow-lg ring-1 ring-[#9b7a46]/30 ${className}`}>
      {/* Cabecera de la tarjeta */}
      <div className="flex items-center justify-between border-b border-[#9b7a46]/25 px-4 py-3">
        <div className="flex items-center gap-2">
          <QrCode size={15} className="text-[#8a6528]" />
          <div>
            <p className="text-[8px] font-bold uppercase tracking-[0.3em] text-[#9b7a46]">
              Restaurante Sabores
            </p>
            <h3 className="font-display text-lg font-bold leading-none">Mesa {mesa.numero}</h3>
          </div>
        </div>
        <span
          className={`rounded-full px-2 py-1 text-[9px] font-bold uppercase tracking-wide ${
            mesa.bloqueada ? 'bg-amber-400 text-amber-950' : 'bg-emerald-400 text-emerald-950'
          }`}
        >
          {mesa.bloqueada ? 'Ocupada' : 'Libre'}
        </span>
      </div>

      <div className="qr-cuerpo flex flex-col px-4 py-5 text-center">
        {/* QR */}
        <div className="mx-auto w-fit rounded-lg bg-white p-2 shadow-md ring-1 ring-[#9b7a46]/25">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={mesa.qr}
            alt={`QR de la mesa ${mesa.numero}`}
            className="h-36 w-36"
          />
        </div>
        <p className="mt-3 font-display text-sm font-bold italic text-[#8a6528]">
          Escanea y abre tu carta
        </p>
        <p className="mt-1 break-all text-[8px] leading-tight text-[#6b5638]/60 no-print">{mesa.url}</p>

        {/* Cinta de servicios */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-y border-[#9b7a46]/25 py-2 text-[8px] font-bold uppercase tracking-[0.18em] text-[#8a6528]">
          <span>Carta digital</span>
          <span className="text-[#9b7a46]">✦</span>
          <span>Pago en caja</span>
          <span className="text-[#9b7a46]">✦</span>
          <span>Comanda en vivo</span>
          <span className="text-[#9b7a46]">✦</span>
          <span>Sesión por QR</span>
        </div>

        {/* Tres pasos */}
        <p className="font-display mt-4 text-base font-bold text-[#3a2c1a]">
          Tres pasos, <span className="italic text-[#8a6528]">cero esperas</span>
        </p>
        <div className="mt-3 space-y-2 text-left">
          {pasos.map((paso, i) => {
            const Icono = paso.icono;
            return (
              <div key={paso.titulo} className="flex items-start gap-2">
                <span className="font-display mt-0.5 w-4 shrink-0 text-[10px] italic text-[#9b7a46]">
                  {['I', 'II', 'III'][i]}
                </span>
                <Icono size={13} className="mt-0.5 shrink-0 text-[#8a6528]" />
                <div>
                  <p className="text-[11px] font-bold leading-tight">{paso.titulo}</p>
                  <p className="text-[9px] leading-tight text-[#6b5638]/70">{paso.texto}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 border-t border-[#9b7a46]/25 pt-2 text-center">
          <p className="font-display text-[10px] italic text-[#9b7a46]">Gracias por visitarnos</p>
        </div>
      </div>

      {/* Solo en pantalla: liberar mesa */}
      <button
        type="button"
        onClick={onLiberar}
        disabled={!mesa.bloqueada || liberando}
        className="no-print w-full bg-[#3a2c1a] py-2.5 text-[11px] font-bold uppercase tracking-wider text-[#f6f0e3] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {liberando ? 'Liberando...' : 'Liberar mesa'}
      </button>
    </article>
  );
}

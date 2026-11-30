import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { api } from '@/lib/api';
import { responder, type RespuestaAsistente } from '@/lib/asistente';
import type { DatosAsistente, Producto } from '@/lib/types';

interface Mensaje {
  id: number;
  quien: 'bot' | 'yo';
  texto: string;
  sugerencias?: Producto[];
}

/** Asistente virtual del comensal: recomienda, explica ingredientes y arma pedidos. */
export function AsistenteVirtual({
  tokenMesa,
  onAgregar,
}: {
  tokenMesa: string;
  onAgregar: (producto: Producto) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [datos, setDatos] = useState<DatosAsistente | null>(null);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    {
      id: 0,
      quien: 'bot',
      texto:
        '¡Hola! Soy el asistente de Sabores. Puedo recomendarte el plato más pedido, ' +
        'decirte ingredientes y ayudarte a pedir. ¿Qué te apetece?',
    },
  ]);
  const finRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .datosAsistente()
      .then(setDatos)
      .catch(() => setDatos(null));
  }, []);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [mensajes, abierto]);

  function enviar(pregunta?: string) {
    const mensaje = (pregunta ?? texto).trim();
    if (!mensaje || !datos || enviando) return;
    setEnviando(true);
    setMensajes((prev) => [...prev, { id: Date.now(), quien: 'yo', texto: mensaje }]);
    setTexto('');

    // Un pequeño retardo para que la conversación se sienta natural.
    window.setTimeout(() => {
      const respuesta: RespuestaAsistente = responder(mensaje, datos);
      setMensajes((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          quien: 'bot',
          texto: respuesta.texto,
          sugerencias: respuesta.sugerencias as Producto[],
        },
      ]);
      setEnviando(false);
    }, 350);
  }

  return (
    <>
      {!abierto && (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-ambar px-4 py-3 text-sm font-extrabold text-nocturno shadow-2xl brillo-ambar transition hover:scale-105"
        >
          <Sparkles size={17} /> Asistente
        </button>
      )}

      {abierto && (
        <div className="fixed bottom-4 right-4 z-40 flex h-[30rem] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-ambar/30 bg-nocturno shadow-2xl">
          <div className="flex items-center justify-between border-b border-ambar/20 bg-gradient-to-r from-slate-900 to-carbon px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-ambar/15 text-ambar">
                <Bot size={18} />
              </div>
              <div>
                <p className="text-sm font-bold text-crema">Asistente Sabores</p>
                <p className="text-[10px] text-emerald-300">● En línea</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-crema hover:bg-white/20"
              aria-label="Cerrar asistente"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {mensajes.map((m) => (
              <div key={m.id} className={`flex ${m.quien === 'yo' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                    m.quien === 'yo'
                      ? 'rounded-br-sm bg-ambar text-nocturno'
                      : 'rounded-bl-sm bg-carbon text-crema ring-1 ring-ambar/15'
                  }`}
                >
                  {m.texto}
                  {m.sugerencias && m.sugerencias.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {m.sugerencias.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onAgregar(p);
                            setMensajes((prev) => [
                              ...prev,
                              {
                                id: Date.now(),
                                quien: 'bot',
                                texto: `¡Listo! Agregué ${p.nombre} (S/ ${p.precio}) a tu pedido.`,
                              },
                            ]);
                          }}
                          className="rounded-full bg-ambar px-3 py-1.5 text-[11px] font-bold text-nocturno hover:bg-amber-300"
                        >
                          + Agregar {p.nombre}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {enviando && (
              <p className="text-xs text-crema/40">El asistente está escribiendo...</p>
            )}
            <div ref={finRef} />
          </div>

          {mensajes.length <= 1 && (
            <div className="flex gap-2 overflow-x-auto px-4 pb-2">
              {[
                'Recomiéndame un plato',
                'Ingredientes del ceviche',
                'Opciones vegetarianas',
                'Algo sin gluten',
                'Ver cócteles',
                'El más barato',
              ].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => enviar(s)}
                  className="shrink-0 rounded-full bg-ambar/10 px-3 py-1.5 text-[11px] font-semibold text-ambar ring-1 ring-ambar/25"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              enviar();
            }}
            className="flex items-center gap-2 border-t border-ambar/20 p-3"
          >
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder={datos ? 'Escribe tu pregunta...' : 'Cargando carta...'}
              disabled={!datos}
              className="flex-1 rounded-xl border border-ambar/20 bg-carbon px-3 py-2 text-sm text-crema outline-none placeholder:text-crema/30 focus:border-ambar"
            />
            <button
              type="submit"
              disabled={!datos || !texto.trim() || enviando}
              className="grid h-9 w-9 place-items-center rounded-xl bg-ambar text-nocturno disabled:opacity-40"
              aria-label="Enviar mensaje"
            >
              <Send size={16} />
            </button>
          </form>
          <p className="px-3 pb-2 text-center text-[9px] text-crema/30">Mesa {tokenMesa.slice(0, 6)}</p>
        </div>
      )}
    </>
  );
}

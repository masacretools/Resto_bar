import { useEffect, useState } from 'react';
import { CreditCard, Loader2 } from 'lucide-react';

/** Datos que el backend necesita para cargar la tarjeta tokenizada. */
export interface DatosTarjeta {
  tokenTarjeta: string;
  email: string;
  documento: string;
}

declare global {
  interface Window {
    MercadoPago?: (publicKey: string) => {
      createCardToken(params: Record<string, string>): Promise<{ token?: string; error?: unknown }>;
    };
  }
}

const PUBLIC_KEY = import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY as string | undefined;

/** Formulario de tarjeta: tokeniza en el navegador con el SDK de Mercado Pago. */
export function FormularioTarjeta({
  onToken,
}: {
  onToken: (datos: DatosTarjeta | null) => void;
}) {
  const [numero, setNumero] = useState('');
  const [vencimiento, setVencimiento] = useState('');
  const [cvv, setCvv] = useState('');
  const [nombre, setNombre] = useState('');
  const [email, setEmail] = useState('');
  const [documento, setDocumento] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [listo, setListo] = useState(false);

  useEffect(() => {
    if (!PUBLIC_KEY) {
      setError('Falta VITE_MERCADOPAGO_PUBLIC_KEY para cobrar con tarjeta real.');
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.mercadopago.com/js/v2';
    script.async = true;
    script.onload = () => setListo(true);
    script.onerror = () => setError('No se pudo cargar el SDK de Mercado Pago.');
    document.head.appendChild(script);
    return () => script.remove();
  }, []);

  async function tokenizar() {
    if (!window.MercadoPago || !PUBLIC_KEY) {
      setError('SDK de Mercado Pago no disponible.');
      return;
    }
    const [mes, anio] = vencimiento.split('/').map((s) => s.trim());
    if (!numero || !mes || !anio || !cvv || !nombre) {
      setError('Completa todos los datos de la tarjeta.');
      return;
    }
    setCargando(true);
    setError('');
    try {
      const mp = window.MercadoPago(PUBLIC_KEY);
      const respuesta = await mp.createCardToken({
        cardNumber: numero.replace(/\s/g, ''),
        expirationMonth: mes,
        expirationYear: anio.length === 2 ? `20${anio}` : anio,
        securityCode: cvv,
        cardholderName: nombre,
        identificationType: 'DNI',
        identificationNumber: documento,
      });
      if (!respuesta.token) {
        setError('No se pudo tokenizar la tarjeta. Revisa los datos.');
        return;
      }
      onToken({ tokenTarjeta: respuesta.token, email, documento });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al tokenizar la tarjeta');
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-ambar/20 bg-nocturno/60 p-4">
      <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ambar">
        <CreditCard size={15} /> Tarjeta · Mercado Pago
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <input
          value={numero}
          onChange={(e) => setNumero(e.target.value)}
          placeholder="Número de tarjeta"
          inputMode="numeric"
          className="rounded-lg border border-ambar/20 bg-nocturno px-3 py-2 text-xs text-crema outline-none focus:border-ambar sm:col-span-2"
        />
        <input
          value={vencimiento}
          onChange={(e) => setVencimiento(e.target.value)}
          placeholder="MM/AA"
          inputMode="numeric"
          className="rounded-lg border border-ambar/20 bg-nocturno px-3 py-2 text-xs text-crema outline-none focus:border-ambar"
        />
        <input
          value={cvv}
          onChange={(e) => setCvv(e.target.value)}
          placeholder="CVV"
          inputMode="numeric"
          className="rounded-lg border border-ambar/20 bg-nocturno px-3 py-2 text-xs text-crema outline-none focus:border-ambar"
        />
        <input
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder="Nombre en la tarjeta"
          className="rounded-lg border border-ambar/20 bg-nocturno px-3 py-2 text-xs text-crema outline-none focus:border-ambar sm:col-span-2"
        />
        <input
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Correo del pagador"
          type="email"
          className="rounded-lg border border-ambar/20 bg-nocturno px-3 py-2 text-xs text-crema outline-none focus:border-ambar"
        />
        <input
          value={documento}
          onChange={(e) => setDocumento(e.target.value)}
          placeholder="DNI"
          inputMode="numeric"
          className="rounded-lg border border-ambar/20 bg-nocturno px-3 py-2 text-xs text-crema outline-none focus:border-ambar"
        />
      </div>
      {error && <p className="mt-2 text-[11px] text-red-300">{error}</p>}
      <button
        type="button"
        onClick={tokenizar}
        disabled={!listo || cargando}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-ambar py-2 text-xs font-bold text-nocturno disabled:opacity-40"
      >
        {cargando ? <Loader2 size={14} className="animate-spin" /> : null}
        {cargando ? 'Tokenizando...' : 'Preparar tarjeta'}
      </button>
      <p className="mt-2 text-[10px] text-crema/40">
        Los datos viajan directamente a Mercado Pago; nunca pasan por tu servidor.
      </p>
    </div>
  );
}

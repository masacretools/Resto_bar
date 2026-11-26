
import { useEffect, useRef } from 'react';

/**
 * Vuelve a ejecutar `callback` cada `intervalo` ms.
 * Reemplaza a Socket.IO para que todo funcione en Vercel (serverless).
 */
export function usePolling(callback: () => void, intervalo = 3000): void {
  const referencia = useRef(callback);

  useEffect(() => {
    referencia.current = callback;
  }, [callback]);

  useEffect(() => {
    const id = setInterval(() => referencia.current(), intervalo);
    return () => clearInterval(id);
  }, [intervalo]);
}

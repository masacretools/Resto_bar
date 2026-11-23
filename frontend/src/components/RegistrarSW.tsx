'use client';

import { useEffect } from 'react';

export function RegistrarSW() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // La PWA es opcional: si falla, la app sigue funcionando en el navegador.
      });
    }
  }, []);

  return null;
}

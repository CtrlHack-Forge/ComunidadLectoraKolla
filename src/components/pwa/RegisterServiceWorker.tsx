'use client';

import { useEffect } from 'react';

/** Activa public/sw.js. Solo en la versión compilada, para no estorbar al desarrollar. */
export default function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch((error) => {
      console.warn('No se pudo activar el modo sin conexión:', error);
    });
  }, []);

  return null;
}

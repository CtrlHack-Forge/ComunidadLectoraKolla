import type { MetadataRoute } from 'next';

// Datos que usa el celular al instalar Kolla como app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Kolla — Comunidad Lectora',
    short_name: 'Kolla',
    description: 'Lee, escribe y comparte historias.',
    lang: 'es',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#F8F3EE',
    theme_color: '#F8F3EE',
    categories: ['books', 'education', 'social'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}

import type { Metadata, Viewport } from 'next';
import { DM_Sans, Playfair_Display } from 'next/font/google';
import RegisterServiceWorker from '@/components/pwa/RegisterServiceWorker';
import Providers from './providers';
import { themeScript } from '@/lib/theme-script';
import './globals.css';

// Se descargan al compilar y las sirve el propio sitio: no hay que esperar a Google.
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-playfair-local',
});
const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-dm-sans-local',
});

export const metadata: Metadata = {
  title: 'Kolla — Comunidad Lectora',
  description: 'Lee, escribe y comparte historias.',
  applicationName: 'Kolla',
  appleWebApp: { capable: true, title: 'Kolla', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F8F3EE' },
    { media: '(prefers-color-scheme: dark)', color: '#121212' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${playfair.variable} ${dmSans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}

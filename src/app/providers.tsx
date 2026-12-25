'use client';

import Header from '@/components/header/header';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/lib/theme-provider'; // 👈 importa tu provider

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        {/* Único encabezado del sitio: las páginas no deben incluir el suyo. */}
        <Header />
        {children}
      </AuthProvider>
    </ThemeProvider>
  );
}

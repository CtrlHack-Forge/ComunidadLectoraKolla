'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import LoginShell from './components/LoginShell';
import LoginCard from './components/LoginCard';
import LoginHeader from './components/LoginHeader';
import LoginForm from './components/LoginForm';
import { safeRedirect } from '@/lib/safeRedirect';


export default function Login() {
  const params = useSearchParams();
  // Solo se permiten destinos dentro de Kolla (evita mandar a la persona a otro sitio).
  const redirectParam = safeRedirect(params.get('redirect'));

  return (
    <div className="flex flex-col min-h-[calc(100dvh-var(--header-height))]">
      <main className="flex-1">
        <LoginShell>
          <LoginCard>
            <LoginHeader />
            <LoginForm redirectParam={redirectParam} />
          </LoginCard>
        </LoginShell>
      </main>
    </div>
  );
}

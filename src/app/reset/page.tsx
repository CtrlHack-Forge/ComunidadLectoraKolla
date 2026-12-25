'use client';

import React from 'react';
import Footer from '@/components/footer/footer';
import ResetForm from '@/modules/reset/components/ResetForm';

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col min-h-[calc(100dvh-var(--header-height))]">
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <ResetForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}

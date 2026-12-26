const isDev = process.env.NODE_ENV === 'development';

// De qué sitios puede cargar cosas la página. Si se agrega un servicio externo
// nuevo, hay que sumarlo aquí o el navegador lo bloquea.
const contentSecurityPolicy = [
  "default-src 'self'",
  // Next.js escribe scripts dentro de la página, por eso hace falta 'unsafe-inline'.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  // Los avatares y portadas pueden venir de Google, Cloudinary u otros sitios.
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.cloudinary.com${isDev ? ' ws:' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
  images: {
    domains: ['res.cloudinary.com'],
  },
  // En Production las variables se guardaron sin el prefijo NEXT_PUBLIC_
  // (Vercel no deja usarlo ahi). Se copian al nombre que lee el codigo.
  // La URL y la clave anon son publicas por diseno.
  env: {
    NEXT_PUBLIC_SUPABASE_URL:
      process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '',
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '',
  },
};

module.exports = nextConfig;

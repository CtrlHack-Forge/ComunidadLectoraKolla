/** @type {import('next').NextConfig} */
const nextConfig = {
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

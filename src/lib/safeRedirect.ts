// Devuelve un destino seguro para después del login.
// Solo acepta rutas internas de Kolla (por ejemplo "/biblioteca").
// Cualquier otra cosa (otro sitio, "//otro.com", "@otro.com", "\\otro.com",
// caracteres invisibles) se cambia por el destino por defecto.
export function safeRedirect(value: string | null | undefined, fallback = '/'): string {
  if (!value) return fallback;

  // Debe empezar por "/" pero no por "//" ni "/\" (el navegador los lee como otro sitio).
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return fallback;
  }

  // Sin barras invertidas ni caracteres de control (tabulador, salto de línea...),
  // que el navegador puede borrar y convertir "/\t/otro.com" en "//otro.com".
  if (/[\\\u0000-\u001F\u007F]/.test(value)) return fallback;

  // Comprobación final: al resolverla, tiene que seguir en el mismo sitio.
  try {
    const base = 'https://kolla.invalid';
    const url = new URL(value, base);
    if (url.origin !== base) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}

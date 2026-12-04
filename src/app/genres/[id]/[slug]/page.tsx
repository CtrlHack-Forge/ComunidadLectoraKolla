// app/genres/[id]/[slug]/page.tsx (server component)
import { redirect } from 'next/navigation';

export default async function GenreRedirectPage({ params }: { params: Promise<{ id: string; slug: string }> }) {
  const { id } = await params;

  // Redirige a la biblioteca con query param "genre"
  // Asegúrate que app/biblioteca/page.tsx lea searchParams.genre
  redirect(`/biblioteca?genre=${encodeURIComponent(id)}`);
}

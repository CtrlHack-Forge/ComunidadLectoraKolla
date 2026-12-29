import React from "react";
import Footer from "@/components/footer/footer";
import EditarCapitulo from "@/modules/escritura/pages/editarCapitulo";

interface Props {
  params: Promise<{ id: string; chapterId: string }>;
}

export default async function Page({ params }: Props) {
  const { id, chapterId } = await params;
  return (
    <div className="flex flex-col min-h-[calc(100dvh-var(--header-height))]">
      <main className="flex-1">
        <EditarCapitulo storyId={id} chapterId={chapterId} />
      </main>
      <Footer />
    </div>
  );
}

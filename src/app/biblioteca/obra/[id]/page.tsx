// Ruta antigua: la ficha de la historia vive en /biblioteca/ver-info/[id].
// Se mantiene solo para que los enlaces viejos sigan funcionando.
import { redirect } from 'next/navigation';

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  redirect(`/biblioteca/ver-info/${encodeURIComponent(id)}`);
}

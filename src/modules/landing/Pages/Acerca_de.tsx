import React from 'react';
import { BookOpen, PenLine, Users } from 'lucide-react';
import InfoPage, { InfoCard, InfoCta, InfoSection } from '@/components/info/InfoPage';
import styles from '@/components/info/InfoPage.module.css';
import KollaBook from '../components/KollaBook';

const offers = [
  {
    icon: <BookOpen />,
    title: 'Leer',
    text: 'Historias de autores bolivianos, para buscar por título, autor, género o etiqueta.',
  },
  {
    icon: <PenLine />,
    title: 'Escribir',
    text: 'Un espacio para crear tus historias, ordenarlas en capítulos y publicarlas.',
  },
  {
    icon: <Users />,
    title: 'Conectar',
    text: 'Un punto de encuentro entre lectores, escritores emergentes y amantes de la literatura.',
  },
];

const AcercaDe: React.FC = () => (
  <InfoPage
    title="Conectamos mentes"
    highlight="a través de las palabras"
    lead="Kolla es la Comunidad Lectora Bolivia: una plataforma para fomentar la lectura, la escritura y el intercambio cultural en el país, en un espacio inclusivo y colaborativo."
    aside={<KollaBook />}
  >
    <InfoSection title="Qué puedes hacer en Kolla">
      <div className={styles.grid}>
        {offers.map(({ icon, title, text }, i) => (
          <InfoCard key={title} icon={icon} title={title} index={i}>{text}</InfoCard>
        ))}
      </div>
    </InfoSection>
    <InfoCta
      title="Únete a la comunidad"
      text="Descubre nuevos mundos, inspírate con historias locales y ayuda a crecer a la literatura boliviana."
      links={[
        { label: 'Leer historias', href: '/biblioteca' },
        { label: 'Resolver dudas', href: '/ayuda' },
      ]}
    />
  </InfoPage>
);

export default AcercaDe;

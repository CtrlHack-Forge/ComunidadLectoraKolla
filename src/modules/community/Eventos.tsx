import React from 'react';
import { BookOpen, CalendarClock, MessagesSquare, PenLine } from 'lucide-react';
import InfoPage, { InfoCard, InfoCta, InfoSection } from '@/components/info/InfoPage';
import styles from '@/components/info/InfoPage.module.css';

// Cuando haya fechas confirmadas se muestran aquí; mientras tanto no se anuncian eventos inventados.
const kinds = [
  {
    icon: <MessagesSquare />,
    title: 'Charlas con autores',
    text: 'Conversaciones para conocer a quien está detrás de la historia y hacerle tus preguntas.',
  },
  {
    icon: <PenLine />,
    title: 'Talleres de escritura',
    text: 'Sesiones prácticas para empezar un texto, destrabarlo o darle una segunda vida.',
  },
  {
    icon: <BookOpen />,
    title: 'Presentaciones de libros',
    text: 'El primer encuentro de una obra nueva con sus lectores.',
  },
];

const Eventos: React.FC = () => (
  <InfoPage
    title="Eventos de"
    highlight="autores bolivianos"
    lead="Encuentros para que lectores y autores se conozcan fuera de las páginas."
  >
    <InfoSection>
      <div className={`reveal-item ${styles.notice}`}>
        <CalendarClock aria-hidden="true" />
        <p>
          <strong>Todavía no hay fechas anunciadas.</strong>
          Las publicaremos en esta página apenas estén confirmadas.
        </p>
      </div>
    </InfoSection>
    <InfoSection title="Los encuentros que queremos hacer">
      <div className={styles.grid}>
        {kinds.map(({ icon, title, text }, i) => (
          <InfoCard key={title} icon={icon} title={title} index={i}>{text}</InfoCard>
        ))}
      </div>
    </InfoSection>
    <InfoCta
      title="Mientras tanto, conoce a los autores"
      text="Llega al primer encuentro con una lectura empezada."
      links={[
        { label: 'Ver autores', href: '/community/autores' },
        { label: 'Leer historias', href: '/biblioteca' },
      ]}
    />
  </InfoPage>
);

export default Eventos;

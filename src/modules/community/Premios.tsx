import React from 'react';
import { Award, Feather, Mountain, Trophy } from 'lucide-react';
import InfoPage, { InfoCard, InfoCta, InfoSection } from '@/components/info/InfoPage';
import styles from '@/components/info/InfoPage.module.css';

const awards = [
  {
    icon: <Award />,
    title: 'Mejor Autor Novel',
    text: 'Para nuevos talentos que sorprenden con una voz y una creatividad propias.',
  },
  {
    icon: <Mountain />,
    title: 'Literatura Boliviana',
    text: 'Para obras que representan la riqueza cultural y literaria de Bolivia.',
  },
  {
    icon: <Feather />,
    title: 'Poesía Joven',
    text: 'Para la voz poética de las nuevas generaciones.',
  },
];

const Premios: React.FC = () => (
  <InfoPage
    title="Premios"
    highlight="Comunidad Lectora"
    lead="Un reconocimiento a quienes escriben las historias que nos reúnen."
  >
    <InfoSection>
      <div className={`reveal-item ${styles.notice}`}>
        <Trophy aria-hidden="true" />
        <p>
          <strong>Aún no hay una convocatoria abierta.</strong>
          Las bases y las fechas se publicarán en esta página.
        </p>
      </div>
    </InfoSection>
    <InfoSection title="Las categorías">
      <div className={styles.grid}>
        {awards.map(({ icon, title, text }, i) => (
          <InfoCard key={title} icon={icon} title={title} index={i}>{text}</InfoCard>
        ))}
      </div>
    </InfoSection>
    <InfoCta
      title="Ve preparando tu historia"
      text="Empieza hoy el texto que quieras presentar cuando se abra la convocatoria."
      links={[
        { label: 'Empezar a escribir', href: '/escritura/mis-historias' },
        { label: 'Leer historias', href: '/biblioteca' },
      ]}
    />
  </InfoPage>
);

export default Premios;

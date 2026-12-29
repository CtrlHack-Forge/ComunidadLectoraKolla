import React from 'react';
import InfoPage, { InfoCta } from '@/components/info/InfoPage';
import InteractiveBook from '@/modules/landing/components/InteractiveBook';
import RevealSection from '@/modules/landing/components/RevealSection';
import styles from './styles/Autores.module.css';

const authors = [
  {
    name: 'Jaime Saenz',
    origin: 'La Paz, 1921',
    bio: 'Poeta y narrador. La noche, la muerte y la ciudad de La Paz recorren toda su obra.',
    works: ['Felipe Delgado', 'La noche', 'El frío'],
    color: '#1F2A33',
  },
  {
    name: 'Adolfo Cáceres Romero',
    origin: 'Oruro, 1937',
    bio: 'Novelista, cuentista e investigador de la literatura boliviana.',
    works: ['La mansión de los elegidos', 'La saga del esclavo', 'Octubre negro'],
    color: '#7D3F38',
  },
  {
    name: 'Óscar Cerruto',
    origin: 'La Paz, 1912',
    bio: 'Poeta y narrador. Su primera novela retrata los años de la Guerra del Chaco.',
    works: ['Aluvión de fuego', 'Cerco de penumbras', 'Patria de sal cautiva'],
    color: '#5E3440',
  },
  {
    name: 'Gaby Vallejo',
    origin: 'Cochabamba, 1941',
    bio: 'Novelista y maestra, referente de la literatura infantil y juvenil del país.',
    works: ['Hijo de opa', 'Los vulnerables'],
    color: '#264653',
  },
];

const Autores: React.FC = () => (
  <InfoPage
    title="Autores"
    highlight="nacionales"
    lead="Cuatro voces de la literatura boliviana para empezar a leer. Abre cada libro y descubre sus obras."
  >
    <RevealSection className={styles.authors}>
      {authors.map(({ name, origin, bio, works, color }, i) => (
        <article
          key={name}
          className={`reveal-item scene-3d ${styles.author}`}
          style={{ '--i': i } as React.CSSProperties}
        >
          <InteractiveBook
            className={styles.book}
            title={name}
            spine={color}
            cover={
              <div className={styles.cover}>
                <strong>{name}</strong>
                <span>{origin}</span>
              </div>
            }
            page={
              <ul className={styles.works}>
                {works.map((work) => <li key={work}>{work}</li>)}
              </ul>
            }
          />
          <h2>{name}</h2>
          <p className={styles.origin}>{origin}</p>
          <p>{bio}</p>
          <p className={styles.worksText}>
            <strong>Obras:</strong> {works.join(', ')}.
          </p>
        </article>
      ))}
    </RevealSection>
    <InfoCta
      title="Y las voces que vienen"
      text="En Kolla también se publican historias nuevas de autores bolivianos."
      links={[{ label: 'Leer historias', href: '/biblioteca' }]}
    />
  </InfoPage>
);

export default Autores;

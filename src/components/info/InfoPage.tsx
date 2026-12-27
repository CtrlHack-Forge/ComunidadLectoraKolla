import React from 'react';
import Link from 'next/link';
import Footer from '@/components/footer/footer';
import RevealSection from '@/modules/landing/components/RevealSection';
import '@/modules/landing/styles/landing.css';
import '@/modules/landing/styles/animations.css';
import styles from './InfoPage.module.css';

type InfoPageProps = {
  title: string;
  highlight: string;
  lead: string;
  /** Lo que acompaña al título. Sin esto, el título va centrado. */
  aside?: React.ReactNode;
  children: React.ReactNode;
};

/** Armazón de las páginas informativas: la misma portada, fondo y pie que el inicio. */
const InfoPage: React.FC<InfoPageProps> = ({ title, highlight, lead, aside, children }) => (
  <div className={styles.page}>
    <main className={styles.main}>
      <section className={`scene-3d ${styles.hero}`} data-split={aside ? '' : undefined}>
        <div className={styles.heroText}>
          <h1 className={`fade-in-up ${styles.title}`}>
            {title} <span>{highlight}</span>
          </h1>
          <p className={`fade-in-up delay-1 ${styles.lead}`}>{lead}</p>
        </div>
        {aside && <div className="fade-in-up delay-2">{aside}</div>}
      </section>
      {children}
    </main>
    <Footer />
  </div>
);

export const InfoSection: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <RevealSection className={styles.section}>
    {title && <h2 className={`reveal-item ${styles.heading}`}>{title}</h2>}
    {children}
  </RevealSection>
);

type InfoCardProps = { icon: React.ReactNode; title: string; index: number; children: React.ReactNode };

export const InfoCard: React.FC<InfoCardProps> = ({ icon, title, index, children }) => (
  <article className={`reveal-item ${styles.card}`} style={{ '--i': index + 1 } as React.CSSProperties}>
    <span className={styles.medal} aria-hidden="true">{icon}</span>
    <h3>{title}</h3>
    <p>{children}</p>
  </article>
);

type InfoCtaProps = {
  title: string;
  text: string;
  links: { label: string; href: string }[];
};

/** Cierre de la página. El primer enlace es la acción principal. */
export const InfoCta: React.FC<InfoCtaProps> = ({ title, text, links }) => (
  <RevealSection className={styles.section}>
    <div className={`reveal-item ${styles.cta}`}>
      <h2>{title}</h2>
      <p>{text}</p>
      <div className={styles.ctaLinks}>
        {links.map(({ label, href }) => (
          <Link key={href} href={href}>{label}</Link>
        ))}
      </div>
    </div>
  </RevealSection>
);

export default InfoPage;

import React from 'react';
import InteractiveBook from './InteractiveBook';
import '@/modules/landing/styles/HeroSection.css';

/** El libro de Kolla: el mismo en la portada y en Acerca de. */
const KollaBook: React.FC = () => (
  <InteractiveBook
    className="hero-book"
    title="Kolla"
    spine="#7D3F38"
    cover={
      <div className="hero-cover">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d="M36 4H64V22H78V36H96V64H78V78H64V96H36V78H22V64H4V36H22V22H36Z" fill="currentColor" />
          <circle cx="50" cy="50" r="20" fill="#8C463E" />
          <circle cx="50" cy="50" r="11" fill="currentColor" />
        </svg>
        <strong>KOLLA</strong>
        <span>Tu próxima historia</span>
      </div>
    }
    page={
      <>
        <strong className="hero-page-title">Aquí empieza tu historia.</strong>
        <span className="hero-page-line" />
        <span className="hero-page-line" />
        <span className="hero-page-line" />
        <span className="hero-page-line" />
      </>
    }
  />
);

export default KollaBook;

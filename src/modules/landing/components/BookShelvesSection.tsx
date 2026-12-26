import React from 'react';
import Image from 'next/image';
import RevealSection from './RevealSection';
import '@/modules/landing/styles/BookShelvesSection.css';

import LIBRO1 from '../assets/LIBRO1.jpeg';
import LIBRO2 from '../assets/LIBRO2.jpg';
import LIBRO3 from '../assets/violin-del-diablo.jpeg';
import LIBRO4 from '../assets/origenes-del-totalitarismo.jpeg';
import LIBRO5 from '../assets/la-peste.jpeg';
import LIBRO6 from '../assets/racismo-y-poder-en-bolivia.jpeg';
/*import LIBRO7 from '../assets/_Perú, 1890-1977_ es la reedición del clásico libro de Rosemary Thorp y Geoffrey Bertram, uno de los primeros estudios de largo aliento de la economía nacional del siglo XX_.jpeg';*/
import LIBRO8 from '../assets/libro8.jpeg';

const BookShelvesSection: React.FC = () => {
  const leftBooks = [
    { src: LIBRO1.src, alt: 'Libro 1' },
    { src: LIBRO2.src, alt: 'Libro 2' },
    { src: LIBRO3.src, alt: 'Libro 3' },
    { src: LIBRO4.src, alt: 'Libro 4' },
  ];

  const rightBooks = [
    { src: LIBRO5.src, alt: 'Libro 5' },
    { src: LIBRO6.src, alt: 'Libro 6' },
   /* { src: LIBRO7.src, alt: 'Libro 7' },*/
    { src: LIBRO8.src, alt: 'Libro 8' },
  ];

  const shelf = (books: typeof leftBooks, firstTurn: number) => (
    <div className="shelf">
      {books.map((book, index) => (
        <div
          key={book.alt}
          className="shelf-board reveal-item"
          style={{ '--i': firstTurn + index } as React.CSSProperties}
        >
          <Image src={book.src} alt={book.alt} width={80} height={120} className="landing-cover shelf-book" />
        </div>
      ))}
    </div>
  );

  return (
    <RevealSection className="book-shelves-section">
      <div className="shelves-container">
        {shelf(leftBooks, 2)}
        <div className="shelf-text">
          <h2 className="landing-heading reveal-item">
            <span>Todos los géneros.</span>
            <span className="highlight">Todos los tropos.</span>
            <span>Todos tuyos.</span>
          </h2>
          <p className="landing-lead reveal-item" style={{ '--i': 1 } as React.CSSProperties}>
            Encuentra tu próxima lectura favorita, sea cual sea tu estado de ánimo o vibra (no te juzgamos).
          </p>
        </div>
        {shelf(rightBooks, 2)}
      </div>
    </RevealSection>
  );
};

export default BookShelvesSection;

'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import RevealSection from './RevealSection';
import Book3D from './Book3D';
import InteractiveBook from './InteractiveBook';
import { books } from '../data/books';
import '@/modules/landing/styles/BookShelvesSection.css';

const BookShelvesSection: React.FC = () => {
  const [chosen, setChosen] = useState(books[3]);

  const shelf = (from: number, to: number) => (
    <div className="shelf">
      {books.slice(from, to).map((book, index) => (
        <div
          key={book.title}
          className="shelf-board reveal-item"
          style={{ '--i': 2 + index } as React.CSSProperties}
        >
          <button
            type="button"
            className="shelf-book"
            aria-label={`Sacar del estante: ${book.title}`}
            aria-pressed={book === chosen}
            onClick={() => setChosen(book)}
          >
            <Book3D
              title={book.title}
              spine={book.spine}
              cover={<Image src={book.cover} alt="" width={96} className="landing-cover" />}
            />
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <RevealSection className="book-shelves-section scene-3d">
      <div className="shelves-container">
        {shelf(0, 4)}
        <div className="shelf-text">
          <h2 className="landing-heading reveal-item">
            <span>Todos los géneros.</span>
            <span className="highlight">Todos los tropos.</span>
            <span>Todos tuyos.</span>
          </h2>
          <p className="landing-lead reveal-item" style={{ '--i': 1 } as React.CSSProperties}>
            Encuentra tu próxima lectura favorita, sea cual sea tu estado de ánimo o vibra (no te juzgamos).
          </p>
          <div className="shelf-chosen reveal-item" style={{ '--i': 2 } as React.CSSProperties}>
            {/* La clave hace que cada libro elegido entre girando. */}
            <InteractiveBook
              key={chosen.title}
              title={chosen.title}
              spine={chosen.spine}
              cover={<Image src={chosen.cover} alt="" width={256} />}
              page={
                <>
                  <strong>{chosen.title}</strong>
                  <span>¿Ya lo leíste? Cuéntaselo a la comunidad.</span>
                </>
              }
            />
            <p className="shelf-hint" aria-live="polite">
              <strong>{chosen.title}</strong>
              <span>Toca otro libro del estante para sacarlo.</span>
            </p>
          </div>
        </div>
        {shelf(4, 7)}
      </div>
    </RevealSection>
  );
};

export default BookShelvesSection;

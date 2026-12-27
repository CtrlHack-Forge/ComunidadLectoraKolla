'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { getImageProps } from 'next/image';
import RevealSection from './RevealSection';
import '@/modules/landing/styles/BookGallerySection.css'; // Import custom styles

import { books } from '../data/books';

const DomeGallery = dynamic(() => import('../../../components/DomeGallery.jsx'), { ssr: false });

// La galería dibuja 175 imágenes: se usan copias livianas, no el archivo original.
const covers = books.map((book) => {
  const { props } = getImageProps({ src: book.cover, alt: book.title, width: 192 }); // el doble en pantallas nítidas: 384
  return { src: props.src, alt: props.alt };
});
const bookImages = [...covers, ...covers];

const BookGallerySection: React.FC = () => {
  const holderRef = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);

  // Se carga recién al llegar: está justo debajo de la primera pantalla.
  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNearby(true);
        observer.disconnect();
      },
      { rootMargin: '50px' }
    );
    observer.observe(holder);
    return () => observer.disconnect();
  }, []);

  return (
    <RevealSection className="book-gallery-section">
      <div className="book-gallery-container">
        <h2 className="landing-heading book-gallery-title reveal-item">Galería de Libros</h2>
        <div ref={holderRef} style={{ height: '500px' }}>
          {nearby && (
            <DomeGallery
              images={bookImages}
              idleSpeed={3}
              imageFilter="var(--cover-tint)"
              openedImageFilter="none"
              imageBorderRadius="12px"
              openedImageBorderRadius="16px"
              overlayBlurColor="var(--kolla-background)"
            />
          )}
        </div>
      </div>
    </RevealSection>
  );
};

export default BookGallerySection;

'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { getImageProps } from 'next/image';
import { useTheme } from '../../../lib/theme-provider';
import '@/modules/landing/styles/BookGallerySection.css'; // Import custom styles

import LIBRO3 from '../assets/violin-del-diablo.jpeg';
import LIBRO1 from '../assets/LIBRO1.jpeg';
import LIBRO2 from '../assets/LIBRO2.jpg';
import LIBRO4 from '../assets/origenes-del-totalitarismo.jpeg';
import LIBRO5 from '../assets/la-peste.jpeg';
import LIBRO6 from '../assets/racismo-y-poder-en-bolivia.jpeg';
/*import LIBRO7 from '../assets/_Perú, 1890-1977_ es la reedición del clásico libro de Rosemary Thorp y Geoffrey Bertram, uno de los primeros estudios de largo aliento de la economía nacional del siglo XX_.jpeg';*/
import LIBRO8 from '../assets/libro8.jpeg';

const DomeGallery = dynamic(() => import('../../../components/DomeGallery.jsx'), { ssr: false });

// La galería dibuja 175 imágenes: se usan copias livianas, no el archivo original.
const covers = [LIBRO1, LIBRO2, LIBRO3, LIBRO4, LIBRO5, LIBRO6, /* LIBRO7, */ LIBRO8].map((src, i) => {
  const { props } = getImageProps({ src, alt: `Libro ${i + 1}`, width: 192 }); // el doble en pantallas nítidas: 384
  return { src: props.src, alt: props.alt };
});
const bookImages = [...covers, ...covers];

const BookGallerySection: React.FC = () => {
  const { theme } = useTheme();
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

  const overlayBlurColor = theme === 'dark' ? '#1a1a1a' : '#F8F3EE';

  return (
    <section className="book-gallery-section">
      <div className="book-gallery-container">
        <h2 className="book-gallery-title">Galería de Libros</h2>
        <div ref={holderRef} style={{ height: '500px' }}>
          {nearby && (
            <DomeGallery
              images={bookImages}
              grayscale={false}
              imageBorderRadius="20px"
              openedImageBorderRadius="30px"
              overlayBlurColor={overlayBlurColor}
            />
          )}
        </div>
      </div>
    </section>
  );
};

export default BookGallerySection;

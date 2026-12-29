import React from 'react';
import '@/modules/landing/styles/Book3D.css';

type Book3DProps = {
  title: string;
  cover: React.ReactNode;
  spine: string;
  /** Lo que se lee al abrir el libro. Sin esto, solo se dibujan hojas en blanco. */
  page?: React.ReactNode;
};

/** Un libro con volumen: tapa que se abre, lomo, hojas y contratapa. El tamaño viene de --bw, --bh y --bd. */
const Book3D: React.FC<Book3DProps> = ({ title, cover, spine, page }) => (
  <div className="book3d" style={{ '--spine': spine } as React.CSSProperties}>
    <div className="book3d-back" />
    <div className="book3d-spine">
      <span>{title}</span>
    </div>
    <div className="book3d-edge book3d-edge-right" />
    <div className="book3d-edge book3d-edge-top" />
    <div className="book3d-edge book3d-edge-bottom" />
    <div className="book3d-page">{page}</div>
    <div className="book3d-cover">
      <div className="book3d-front">{cover}</div>
      <div className="book3d-inside" />
    </div>
  </div>
);

export default Book3D;

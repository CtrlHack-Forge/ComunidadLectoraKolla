import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import '@/modules/landing/styles/animations.css'; // Import custom animations
import '@/modules/landing/styles/HeroSection.css'; // Import custom styles

import libro from '../assets/libro-de-educacion.png';
import chat from '../assets/globos-de-texto.png';
import grupo from '../assets/grupo.png';
import InteractiveBook from './InteractiveBook';

const perks = [
  { icon: libro, label: 'Lee' },
  { icon: chat, label: 'Comenta' },
  { icon: grupo, label: 'Conecta' },
];

const HeroSection: React.FC = () => {
  return (
    <section className="landing-section scene-3d">
      <div className="landing-container hero-layout">
        <div className="landing-space-y-6 hero-text">
          <h1 className="landing-title fade-in-up">
            <span className="block">Ven por la historia.</span>
            <span className="block highlight fade-in-up delay-1">Quédate por la conexión.</span>
          </h1>
          <p className="landing-description fade-in-up delay-2">
            Historias mejores que el streaming. Chat de grupos para conectar con lectores y autores bolivianos.
          </p>
          <div className="landing-buttons fade-in-up delay-3">
            <Link
              href="/register"
              className="landing-button-primary pulse-glow"
            >
              Únete ahora
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link
              href="/explore"
              className="landing-button-secondary"
            >
              Explora historias
            </Link>
          </div>
        </div>
        <div className="hero-scene fade-in-up delay-2">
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
          {perks.map(({ icon, label }, i) => (
            <div key={label} className={`hero-perk hero-perk-${i + 1}`}>
              <Image src={icon} alt="" width={32} height={32} />
              {label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;

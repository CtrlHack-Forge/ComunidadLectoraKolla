'use client';

import React, { useEffect, useRef, useState } from 'react';

/** Sección del inicio: sus `.reveal-item` aparecen una sola vez, al llegar a ella. */
const RevealSection: React.FC<{ className: string; children: React.ReactNode }> = ({ className, children }) => {
  const ref = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: '0px 0px -20% 0px' }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className={`reveal ${className}`} data-seen={seen || undefined}>
      {children}
    </section>
  );
};

export default RevealSection;

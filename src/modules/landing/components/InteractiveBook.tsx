'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Book3D from './Book3D';

const REST = { x: -8, y: 28 };
const REST_OPEN = { x: -12, y: 6 };
const POINTER_RANGE = { x: 10, y: 22 };

type InteractiveBookProps = React.ComponentProps<typeof Book3D> & { className?: string };

/**
 * Libro que sigue al puntero, se gira arrastrándolo y se abre al tocarlo.
 * Publica --px y --py (de -1 a 1) en el `.scene-3d` que lo contiene, para que
 * lo que flota alrededor se mueva con él.
 */
const InteractiveBook: React.FC<InteractiveBookProps> = ({ className = '', ...book }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const turnRef = useRef<HTMLDivElement>(null);
  const current = useRef({ ...REST, px: 0, py: 0 });
  const target = useRef({ ...REST, px: 0, py: 0 });
  const drag = useRef<{ x: number; y: number; fromX: number; fromY: number; moved: boolean } | null>(null);
  const frame = useRef(0);
  const openRef = useRef(false);
  const [open, setOpen] = useState(false);

  // El ciclo corre solo mientras el libro se mueve; al llegar a su destino se apaga.
  const move = useCallback(() => {
    if (frame.current) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = stageRef.current?.closest<HTMLElement>('.scene-3d');
    let last = performance.now();

    const step = (now: number) => {
      const c = current.current;
      const t = target.current;
      const pull = still ? 1 : 1 - Math.exp(-Math.min(now - last, 50) / 110);
      last = now;
      let pending = false;
      for (const key of ['x', 'y', 'px', 'py'] as const) {
        const gap = t[key] - c[key];
        if (Math.abs(gap) < (key === 'x' || key === 'y' ? 0.05 : 0.002)) c[key] = t[key];
        else {
          c[key] += gap * pull;
          pending = true;
        }
      }
      if (turnRef.current) turnRef.current.style.transform = `rotateX(${c.x}deg) rotateY(${c.y}deg)`;
      scene?.style.setProperty('--px', c.px.toFixed(3));
      scene?.style.setProperty('--py', c.py.toFixed(3));
      frame.current = pending ? requestAnimationFrame(step) : 0;
    };
    frame.current = requestAnimationFrame(step);
  }, []);

  const aim = useCallback(
    (px: number, py: number) => {
      const rest = openRef.current ? REST_OPEN : REST;
      target.current = { x: rest.x - py * POINTER_RANGE.x, y: rest.y + px * POINTER_RANGE.y, px, py };
      move();
    },
    [move]
  );

  useEffect(() => {
    const scene = stageRef.current?.closest<HTMLElement>('.scene-3d');
    if (!scene) return;
    const canFollow = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
    const follow = (e: PointerEvent) => {
      if (drag.current || e.pointerType !== 'mouse' || !canFollow.matches) return;
      const box = scene.getBoundingClientRect();
      aim(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
    };
    const leave = () => {
      if (!drag.current) aim(0, 0);
    };
    scene.addEventListener('pointermove', follow);
    scene.addEventListener('pointerleave', leave);
    return () => {
      scene.removeEventListener('pointermove', follow);
      scene.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [aim]);

  const toggle = () => {
    openRef.current = !openRef.current;
    setOpen(openRef.current);
    aim(0, 0);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      fromX: current.current.x,
      fromY: current.current.y,
      moved: false,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    target.current.y = d.fromY + dx * 0.7;
    target.current.x = Math.max(-40, Math.min(40, d.fromX - dy * 0.4));
    move();
  };

  const endDrag = (tapped: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (tapped && !d.moved) return toggle();
    // Vuelve a su sitio por el camino corto, sin deshacer las vueltas completas.
    current.current.y -= 360 * Math.round((current.current.y - REST.y) / 360);
    aim(0, 0);
  };

  return (
    <div className={`book-stage ${className}`} data-open={open || undefined}>
      <div
        ref={stageRef}
        className="book-grab"
        aria-hidden="true"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => endDrag(true)}
        onPointerCancel={() => endDrag(false)}
      >
        <div className="book-scroll">
          <div className="book-enter">
            <div className="book-float">
              <div
                ref={turnRef}
                className="book-turn"
                style={{ transform: `rotateX(${REST.x}deg) rotateY(${REST.y}deg)` }}
              >
                <Book3D {...book} />
              </div>
            </div>
          </div>
        </div>
      </div>
      <button type="button" className="book-toggle" aria-expanded={open} onClick={toggle}>
        {open ? 'Cerrar el libro' : 'Abrir el libro'}
        <span className="sr-only">: {book.title}</span>
      </button>
    </div>
  );
};

export default InteractiveBook;

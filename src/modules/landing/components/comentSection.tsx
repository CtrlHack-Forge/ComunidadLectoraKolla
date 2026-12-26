import React from "react";
import Image from "next/image";
import RevealSection from "./RevealSection";
import "../styles/comentsection.css";

import cover from "../assets/la-peste.jpeg";

const comments = [
  {
    user: "auqu33n",
    text: "todos estamos perdiendo la cabeza colectivamente por este capítulo ¿verdad?",
    likes: 105,
  },
  { user: "slowburn_stan", text: "QUE ALGUIEN ME PASE LAS PALOMITAS 🍿", likes: 98 },
];

const turn = (i: number) => ({ "--i": i }) as React.CSSProperties;

const LandingSection: React.FC = () => {
  return (
    <RevealSection className="coment-section">
      <div className="coment-scene">
        <Image
          src={cover}
          alt="Portada de La peste"
          width={220}
          height={330}
          className="landing-cover coment-cover reveal-item"
        />
        {comments.map((c, i) => (
          <div key={c.user} className={`coment-card coment-card-${i + 1} reveal-item`} style={turn(i + 2)}>
            <span className="coment-avatar" aria-hidden="true">
              {c.user[0].toUpperCase()}
            </span>
            <p>
              <strong>{c.user}</strong> {c.text}
            </p>
            <span className="coment-likes">{c.likes} ♥</span>
          </div>
        ))}
      </div>

      <div className="coment-text">
        <h2 className="landing-heading reveal-item">
          Tu club de lectura, <span className="highlight">pero más grande</span> (mucho más grande)
        </h2>
        <p className="landing-lead reveal-item" style={turn(1)}>
          Lee, reacciona y conecta con millones de fans que viven por las mismas historias que tú.
        </p>
      </div>
    </RevealSection>
  );
};

export default LandingSection;

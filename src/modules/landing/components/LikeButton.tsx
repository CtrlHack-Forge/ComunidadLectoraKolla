'use client';

import React, { useState } from 'react';

/** Corazón de muestra: suma uno y suelta corazones. No guarda nada. */
const LikeButton: React.FC<{ likes: number; user: string }> = ({ likes, user }) => {
  const [liked, setLiked] = useState(false);

  return (
    <button
      type="button"
      className="coment-likes"
      aria-pressed={liked}
      aria-label={`Me gusta el comentario de ${user}`}
      onClick={() => setLiked(!liked)}
    >
      {likes + (liked ? 1 : 0)} <span className="coment-heart">♥</span>
      {liked &&
        [0, 1, 2, 3, 4, 5].map((i) => (
          <span key={i} className="coment-burst" aria-hidden="true" style={{ '--n': i } as React.CSSProperties}>
            ♥
          </span>
        ))}
    </button>
  );
};

export default LikeButton;

import React from 'react';

/**
 * Filtro que pinta las portadas con la paleta: lo oscuro en terracota profundo,
 * los medios en terracota (#A85F55) y lo claro en marfil (#F8F3EE).
 * Se aplica desde CSS con `filter: var(--cover-tint)`.
 */
const CoverTint: React.FC = () => (
  <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
    <filter id="kolla-cover-tint" colorInterpolationFilters="sRGB">
      <feColorMatrix type="saturate" values="0" />
      <feComponentTransfer>
        <feFuncR type="table" tableValues="0.22 0.66 0.97" />
        <feFuncG type="table" tableValues="0.09 0.37 0.95" />
        <feFuncB type="table" tableValues="0.08 0.33 0.93" />
      </feComponentTransfer>
    </filter>
  </svg>
);

export default CoverTint;

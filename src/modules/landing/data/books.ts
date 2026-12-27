import cuentos from '../assets/LIBRO1.jpeg';
import monstruos from '../assets/LIBRO2.jpg';
import violin from '../assets/violin-del-diablo.jpeg';
import totalitarismo from '../assets/origenes-del-totalitarismo.jpeg';
import peste from '../assets/la-peste.jpeg';
import racismo from '../assets/racismo-y-poder-en-bolivia.jpeg';
import bestiario from '../assets/libro8.jpeg';

/** Los libros del inicio: los mismos en la burbuja, los estantes y los comentarios. `spine` es el color del lomo. */
export const books = [
  { title: 'Los mejores cuentos de Bolivia', cover: cuentos, spine: '#B3202A' },
  { title: 'Monstruos y obsesiones', cover: monstruos, spine: '#5E3440' },
  { title: 'El violín del diablo', cover: violin, spine: '#1F2A33' },
  { title: 'Los orígenes del totalitarismo', cover: totalitarismo, spine: '#8E0F16' },
  { title: 'La peste', cover: peste, spine: '#2B2B2B' },
  { title: 'Racismo y poder en Bolivia', cover: racismo, spine: '#3A3550' },
  { title: 'El bestiario de las catedrales', cover: bestiario, spine: '#7A6A55' },
];

export type LandingBook = (typeof books)[number];

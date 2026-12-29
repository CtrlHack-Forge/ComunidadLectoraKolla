import React from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import InfoPage, { InfoCta, InfoSection } from '@/components/info/InfoPage';
import styles from '../styles/Ayuda.module.css';

// Solo se explica lo que el sitio ya hace. Al sumar una función, agregar aquí su pregunta.
const topics = [
  {
    title: 'Tu cuenta',
    faqs: [
      {
        question: '¿Cómo creo una cuenta?',
        answer: <>Entra a <Link href="/register">Regístrate</Link> y completa tus datos, o continúa con tu cuenta de Google.</>,
      },
      {
        question: 'Olvidé mi contraseña, ¿qué hago?',
        answer: <>Ve a <Link href="/reset">recuperar contraseña</Link> y escribe el correo con el que te registraste.</>,
      },
      {
        question: '¿Puedo editar mi perfil?',
        answer: 'Sí. Toca tu foto en la esquina superior derecha y entra a Perfil para cambiar tu nombre, tu foto y tu descripción.',
      },
    ],
  },
  {
    title: 'Leer',
    faqs: [
      {
        question: '¿Cómo busco una historia?',
        answer: <>En <Link href="/biblioteca">Historias</Link> puedes buscar por título o autor y filtrar por género y etiqueta. Con tu sesión iniciada, el buscador también está arriba en todas las páginas.</>,
      },
    ],
  },
  {
    title: 'Escribir',
    faqs: [
      {
        question: '¿Cómo publico una historia?',
        answer: 'Con tu sesión iniciada, abre Escribir y entra a Mis historias. Elige «Crear Nueva Historia» y luego agrégale sus capítulos.',
      },
      {
        question: '¿Puedo escribir un capítulo sin publicarlo todavía?',
        answer: 'Sí. Al crear el capítulo, deja sin marcar «Publicar ahora» y publícalo cuando esté listo.',
      },
    ],
  },
];

const Ayuda: React.FC = () => (
  <InfoPage
    title="¿En qué podemos"
    highlight="ayudarte?"
    lead="Respuestas cortas para empezar a leer y a escribir en Kolla."
  >
    {topics.map(({ title, faqs }) => (
      <InfoSection key={title} title={title}>
        <div className={`reveal-item ${styles.list}`}>
          {faqs.map(({ question, answer }) => (
            <details key={question} className={styles.item}>
              <summary>
                {question}
                <ChevronDown aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </InfoSection>
    ))}
    <InfoCta
      title="¿Todo claro?"
      text="La mejor forma de conocer Kolla es abrir una historia."
      links={[
        { label: 'Leer historias', href: '/biblioteca' },
        { label: 'Conocer Kolla', href: '/acerca-de' },
      ]}
    />
  </InfoPage>
);

export default Ayuda;

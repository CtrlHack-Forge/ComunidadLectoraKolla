# K1-02 — MVP de Kolla 2.0 y orden del backlog

> **Estado:** PROPUESTA para decidir en reunión. · **Responsable:** Gera · **Fecha:** 2026-12-17
> Usa los IDs del backlog del Plan Maestro (§09) y de las tareas del plan de trabajo (`docs/KOLLA_PLAN_DE_TRABAJO.md`).
> Responde a la pregunta §15-10 del Plan Maestro: *¿qué funcionalidades entran primero?*

## 1. Tres escalones

```
Kolla 1.0 segura  ──▶  MVP Kolla 2.0  ──▶  Kolla 2.x (después del MVP)
(lo que ya existe,      (dos espacios con      (organización avanzada,
 cerrado y probado)      una sola cuenta)       IA, gamificación, voz)
```

### Escalón 0 — Kolla 1.0 segura (no es el MVP, es el requisito previo)
Lo 🔴 de las Fases 0 y 3 (checklist §D del plan de trabajo). **No se añade ninguna función nueva** salvo el selector de tema (N-10), que ya está pedido.

### Escalón 1 — MVP de Kolla 2.0
**Objetivo en una frase:** *una persona con una sola cuenta puede escribir y publicar sus historias, y leer y guardar las de otros, sin perder su lugar.*

| # | Entra en el MVP | ID backlog | Tarea(s) | Por qué entra |
|---|---|---|---|---|
| 1 | Cuenta única (sin elegir lector/escritor) | EST-03 | K1-01, K3-10a/b | Es la idea central de 2.0 |
| 2 | Selector de espacio Escritor / Lector y navegación unificada | DIS-03 | K2-04, K4-01 | Sin esto los dos espacios no existen |
| 3 | "Continuar leyendo" y progreso entre dispositivos | LEC-07 | K4-03 | Ya existe a medias (`leer.tsx`); poco esfuerzo, mucho valor |
| 4 | Biblioteca personal (guardar, estantes básicos, seguir autor) | LEC-01 | K4-04 | Lo mínimo que hace "suyo" el espacio del lector |
| 5 | Nombre y perfil público del autor | — (S-07) | N-06a/b | Hoy la ficha dice "Por: —" |
| 6 | Sistema de diseño aplicado a todas las pantallas + accesibilidad | DIS-02, DIS-06 | K2-03, K4-02a/b | Coherencia visual de los dos espacios |
| 7 | Proyectos literarios (agrupar historias, privado por defecto) | TAL-02 | K4-06 | Primer paso del "taller"; base de fichas |
| 8 | Fichas de personajes (privadas) | TAL-03 | K4-07 | La función más pedida del espacio escritor |
| 9 | Panel de administración mínimo (usuarios y despublicar con motivo) | ADM-01, ADM-02 (parcial) | K4-11a/b | Necesario para moderar en cuanto haya usuarios reales |
| 10 | Reglas de publicación aplicadas (clasificación de contenido, reportes) | — | K1-04 → K3-03 | Ver `F1_K1-04_reglas_publicacion.md` |

**Criterio de "MVP terminado":** las 10 filas en `Hecha y probada`, pruebas de humo (K3-05) ampliadas a: *registrarse → elegir espacio → crear proyecto → historia → capítulo → publicar → otro usuario la guarda → la lee → cierra → vuelve y continúa donde iba*.

### Fuera del MVP (Escalón 2, en este orden)
| Orden | Qué | ID | Por qué después |
|---|---|---|---|
| 1 | Personalizar lectura (letra, ancho) | LEC-04 / K4-05 | Mejora, no imprescindible |
| 2 | Colecciones y series | ORG-01/02 / K4-09 | Útil cuando haya varias historias por autor |
| 3 | Versión pública de fichas (anti-spoilers) | ORG-04 / K4-10 | Depende de fichas y de reglas de K1-04 |
| 4 | Lugares, cronologías, relaciones | TAL-04/05/06 / K4-08 | Alta complejidad |
| 5 | Corrector con IA real | IAE-01 / K5-01 | Depende de presupuesto y privacidad (K1-05) |
| 6 | Reportes completos y auditoría de admin | ADM-03/04/05 | Tras el panel mínimo |
| 7 | Gamificación opcional | GAM-01 / K5-05 | Opcional por principio |
| 8 | Estanterías inmersivas | LEC-03 / K5-03 | Riesgo de rendimiento en móvil |
| 9 | Recomendaciones, universos compartidos | LEC-05/06, ORG-03 / K5-04 | Necesitan muchos datos/usuarios |
| 10 | Narración con voz | NAR-* / K6-* | Costos y derechos sin evaluar |

## 2. Por qué este recorte
- **Valor visible rápido:** 1–5 cambian la experiencia de todos los usuarios con poco código nuevo (mucho ya existe a medias).
- **Respeta las dependencias del plan:** nada del MVP necesita IA, audio ni presupuesto externo.
- **Reparto equilibrado:** MVP Gera ≈ filas 2, 3, 4, 5b, 6b, 9b; Roger ≈ 1b, 5a, 6a, 7, 8, 9a (según el reparto actual).
- **Riesgo controlado:** las funciones más complejas (fichas públicas, cronologías, IA) quedan fuera hasta que las reglas de acceso estén ordenadas (K3-03).

## 3. Preguntas para la reunión
- [ ] ¿Fichas de personajes (fila 8) entran en el MVP o pasan al escalón 2? (Es lo más grande del MVP.)
- [ ] ¿Panel de admin mínimo (fila 9) en el MVP, o se modera por SQL hasta tener más usuarios?
- [ ] ¿Hay fecha objetivo (entrega académica, demo)? Si la hay, recortar desde abajo de la tabla del MVP.
- [ ] Anotar el MVP aprobado en el Plan Maestro §09 (prioridades) y §14.

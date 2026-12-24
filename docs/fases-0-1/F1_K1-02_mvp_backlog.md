# K1-02 — MVP de Kolla 2.0 y orden del backlog

> **Estado:** APROBADA con Roger (registrada el 2026-12-23). · **Responsable:** Gera · **Fecha:** 2026-12-17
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
| 1 | Cuenta única (sin elegir lector/escritor) | EST-03 | K1-01, K3-10a/b | Aprobado con Roger. Es la idea central de 2.0. |
| 2 | Selector de espacio Escritor / Lector y navegación unificada | DIS-03 | K2-04, K4-01 | Aprobado con Roger. Sin esto los dos espacios no existen. |
| 3 | "Continuar leyendo" y progreso entre dispositivos | LEC-07 | K4-03 | Aprobado con Roger. Ya existe a medias (`leer.tsx`). |
| 4 | Biblioteca personal (guardar historias, estantes básicos y seguir autores) | LEC-01 | K4-04 | Aprobado con Roger. Incluye las tres opciones. |
| 5 | Nombre y perfil público del autor | — (S-07) | N-06a/b | Aprobado con Roger. Hoy la ficha dice "Por: —". |
| 6 | Sistema de diseño aplicado a todas las pantallas + accesibilidad | DIS-02, DIS-06 | K2-03, K4-02a/b | Aprobado con Roger. Se aplica a todas las pantallas del MVP. |
| 7 | Proyectos literarios (agrupar historias, privado por defecto) | TAL-02 | K4-06 | Aprobado con Roger. Primer paso del taller. |
| 8 | Panel de administración mínimo (usuarios y despublicar con motivo) | ADM-01, ADM-02 (parcial) | K4-11a/b | Aprobado con Roger. Necesario para moderar. No depende de las fichas públicas (K4-10). |
| 9 | Reglas de publicación aplicadas (clasificación de contenido) | — | K1-04 → K3-03 | Aprobado con Roger. Reglas básicas en el MVP (ver K1-04); los reportes quedan para después. |

**Criterio de "MVP terminado":** las 9 filas en `Hecha y probada`, pruebas de humo (K3-05) ampliadas a: *registrarse → elegir espacio → crear proyecto → historia → capítulo → publicar → otro usuario la guarda → la lee → cierra → vuelve y continúa donde iba*.

### Fuera del MVP (Escalón 2, en este orden)
| Orden | Qué | ID | Por qué después |
|---|---|---|---|
| 1 | Fichas de personajes privadas | TAL-03 / K4-07 | Aprobado con Roger: quedan para una actualización futura; se priorizan lectura y escritura. |
| 2 | Personalizar lectura (letra, ancho) | LEC-04 / K4-05 | Mejora, no imprescindible |
| 3 | Colecciones y series | ORG-01/02 / K4-09 | Útil cuando haya varias historias por autor |
| 4 | Versión pública de fichas (anti-spoilers) | ORG-04 / K4-10 | Depende de fichas y de reglas de K1-04 |
| 5 | Lugares, cronologías, relaciones | TAL-04/05/06 / K4-08 | Alta complejidad |
| 6 | Corrector con IA real | IAE-01 / K5-01 | Depende de presupuesto y privacidad (K1-05) |
| 7 | Reportes de historias y capítulos, y auditoría de admin | ADM-03/04/05 | Aprobado con Roger: después del MVP. |
| 8 | Gamificación opcional | GAM-01 / K5-05 | Opcional por principio |
| 9 | Estanterías inmersivas | LEC-03 / K5-03 | Riesgo de rendimiento en móvil |
| 10 | Recomendaciones, universos compartidos | LEC-05/06, ORG-03 / K5-04 | Necesitan muchos datos/usuarios |
| 11 | Narración con voz | NAR-* / K6-* | Costos y derechos sin evaluar |

## 2. Por qué este recorte
- **Valor visible rápido:** 1–5 cambian la experiencia de todos los usuarios con poco código nuevo (mucho ya existe a medias).
- **Respeta las dependencias del plan:** nada del MVP necesita IA, audio ni presupuesto externo.
- **Reparto:** ambos participan en el MVP; las tareas compartidas de autor, diseño y administración están divididas en partes de base de datos y pantallas.
- **Riesgo controlado:** las funciones más complejas (fichas públicas, cronologías, IA) quedan fuera hasta que las reglas de acceso estén ordenadas (K3-03).

## 3. Decisiones (aprobadas con Roger, registradas el 2026-12-23)
- [x] Fichas de personajes: quedan fuera del MVP; se priorizan lectura y escritura.
- [x] Panel de administración mínimo: entra en el MVP y no depende de K4-10. La moderación de fichas se define cuando se desarrolle esa función.
- [x] Proyectos literarios: entran en el MVP.
- [x] Biblioteca personal: guardar historias, estantes básicos y seguir autores entran en el MVP.
- [x] «Continuar leyendo» y progreso entre dispositivos: entran en el MVP.
- [x] Nombre y perfil público del autor: entran en el MVP.
- [x] Cuenta única (decisión de K1-01):
  - Se conservan las cuentas existentes; sus usuarios pueden leer y escribir sin registrarse de nuevo.
  - Roles: solo usuario y administrador, sin rol de editor por ahora. Cómo se migran los roles actuales se define en K3-10a.
- [x] Selector de espacio y navegación unificada: entran en el MVP.
- [x] Diseño y accesibilidad: se aplican a todas las pantallas del MVP.
- [x] Reglas básicas de publicación: entran en el MVP; el detalle está en K1-04.
- [x] Fecha objetivo: por ahora no hay fecha de entrega ni de demostración.
- [ ] Anotar el MVP aprobado en el Plan Maestro §09 (prioridades) y §14.

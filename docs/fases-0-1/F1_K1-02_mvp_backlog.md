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
| 1 | Cuenta única (sin elegir lector/escritor) | EST-03 | K1-01, K3-10a/b | Gera propone incluirla en el MVP; pendiente de acordar con Roger en K1-01. |
| 2 | Selector de espacio Escritor / Lector y navegación unificada | DIS-03 | K2-04, K4-01 | Gera propone incluirlo en el MVP; pendiente de acordar con Roger. |
| 3 | "Continuar leyendo" y progreso entre dispositivos | LEC-07 | K4-03 | Gera propone incluirlo en el MVP; pendiente de acordar con Roger. |
| 4 | Biblioteca personal (guardar historias, estantes básicos y seguir autores) | LEC-01 | K4-04 | Gera propone incluir las tres opciones en el MVP; pendiente de acordar con Roger. |
| 5 | Nombre y perfil público del autor | — (S-07) | N-06a/b | Gera propone incluirlos en el MVP; pendiente de acordar con Roger. Hoy la ficha dice "Por: —". |
| 6 | Sistema de diseño aplicado a todas las pantallas + accesibilidad | DIS-02, DIS-06 | K2-03, K4-02a/b | Gera propone incluirlo en el MVP; pendiente de acordar con Roger. |
| 7 | Proyectos literarios (agrupar historias, privado por defecto) | TAL-02 | K4-06 | Gera propone incluirlos en el MVP; pendiente de acordar con Roger. |
| 8 | Panel de administración mínimo (usuarios y despublicar con motivo) | ADM-01, ADM-02 (parcial) | K4-11a/b | Gera propone incluirlo para moderar; pendiente de consultar con Roger. |
| 9 | Reglas de publicación aplicadas (clasificación de contenido) | — | K1-04 → K3-03 | Gera propone incluir reglas básicas en el MVP y dejar los reportes para después; detalles pendientes en K1-04 y acuerdo con Roger. |

**Criterio de "MVP terminado":** las 9 filas en `Hecha y probada`, pruebas de humo (K3-05) ampliadas a: *registrarse → elegir espacio → crear proyecto → historia → capítulo → publicar → otro usuario la guarda → la lee → cierra → vuelve y continúa donde iba*.

### Fuera del MVP (Escalón 2, en este orden)
| Orden | Qué | ID | Por qué después |
|---|---|---|---|
| Por definir | Fichas de personajes privadas | TAL-03 / K4-07 | Gera propone dejarlas para una actualización futura y priorizar la lectura y escritura; pendiente de consultar con Roger. |
| 1 | Personalizar lectura (letra, ancho) | LEC-04 / K4-05 | Mejora, no imprescindible |
| 2 | Colecciones y series | ORG-01/02 / K4-09 | Útil cuando haya varias historias por autor |
| 3 | Versión pública de fichas (anti-spoilers) | ORG-04 / K4-10 | Depende de fichas y de reglas de K1-04 |
| 4 | Lugares, cronologías, relaciones | TAL-04/05/06 / K4-08 | Alta complejidad |
| 5 | Corrector con IA real | IAE-01 / K5-01 | Depende de presupuesto y privacidad (K1-05) |
| 6 | Reportes de historias y capítulos, y auditoría de admin | ADM-03/04/05 | Gera propone dejar los reportes para después del MVP; pendiente de consultar con Roger. |
| 7 | Gamificación opcional | GAM-01 / K5-05 | Opcional por principio |
| 8 | Estanterías inmersivas | LEC-03 / K5-03 | Riesgo de rendimiento en móvil |
| 9 | Recomendaciones, universos compartidos | LEC-05/06, ORG-03 / K5-04 | Necesitan muchos datos/usuarios |
| 10 | Narración con voz | NAR-* / K6-* | Costos y derechos sin evaluar |

## 2. Por qué este recorte
- **Valor visible rápido:** 1–5 cambian la experiencia de todos los usuarios con poco código nuevo (mucho ya existe a medias).
- **Respeta las dependencias del plan:** nada del MVP necesita IA, audio ni presupuesto externo.
- **Reparto:** ambos participan en el MVP; las tareas compartidas de autor, diseño y administración están divididas en partes de base de datos y pantallas.
- **Riesgo controlado:** las funciones más complejas (fichas públicas, cronologías, IA) quedan fuera hasta que las reglas de acceso estén ordenadas (K3-03).

## 3. Preguntas para la reunión
- [ ] Consultar con Roger la propuesta de Gera de dejar las fichas de personajes para después del MVP, priorizando lectura y escritura.
- [ ] Consultar con Roger la propuesta de Gera de incluir el panel de administración mínimo en el MVP.
- [ ] Confirmar con Roger la propuesta de Gera de incluir proyectos literarios en el MVP.
- [ ] Confirmar con Roger la propuesta de Gera de incluir guardar historias, estantes básicos y seguimiento de autores en el MVP.
- [ ] Confirmar con Roger la propuesta de Gera de incluir «continuar leyendo» y progreso entre dispositivos en el MVP.
- [ ] Confirmar con Roger la propuesta de Gera de incluir el nombre y perfil público del autor en el MVP.
- [ ] Acordar con Roger la cuenta única y el tratamiento de los roles actuales en K1-01.
  - Propuesta de Gera: conservar las cuentas existentes y permitir que sus usuarios lean y escriban sin registrarse de nuevo. Pendiente de consultar con Roger y definir la migración de roles en K1-01.
  - Propuesta de Gera: mantener usuarios y administradores, sin un rol de editor por ahora. Pendiente de consultar con Roger y definir qué pasa con los roles existentes.
- [ ] Confirmar con Roger la propuesta de Gera de incluir el selector de espacio y la navegación unificada en el MVP.
- [ ] Confirmar con Roger la propuesta de Gera de aplicar el diseño y la accesibilidad a todas las pantallas del MVP.
- [ ] Acordar con Roger las reglas básicas de publicación para el MVP; definir sus detalles en K1-04.
- [ ] Consultar con Roger la propuesta de que el panel mínimo no dependa de K4-10 y que la moderación de fichas se defina cuando se desarrolle esa función.
- [x] Fecha objetivo: Gera indica que por ahora no hay una fecha de entrega ni de demostración.
- [ ] Anotar el MVP aprobado en el Plan Maestro §09 (prioridades) y §14.

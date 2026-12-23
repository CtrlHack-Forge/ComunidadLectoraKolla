# K1-04 — Reglas de publicación: qué es público, spoilers, contenido adulto y moderación

> **Estado:** PROPUESTA para decidir en reunión. · **Responsable:** Gera · **Fecha:** 2026-12-17
> **Desbloquea:** K2-02 de Roger (modelo de datos y tabla de permisos) y K3-03 (reglas de acceso).
> Se apoya en los principios del Plan Maestro §04.5: *privado por defecto; publicar es explícito y reversible; contenido de trabajo ≠ contenido publicado.*

## 1. Qué es público (propuesta)

| Elemento | Público cuando… | Quién más lo ve siempre |
|---|---|---|
| Historia (ficha: título, descripción, portada, etiquetas) | `status = 'published'` y no borrada | El autor; admin/moderación |
| Capítulo | `is_published = true` **y** su historia es pública | El autor; admin/moderación |
| Capítulo no publicado / borrador (`chapter_drafts`) | Nunca | Solo el autor (admin solo por moderación, con registro) |
| Historia `draft`, `active` o borrada | Nunca (ver N-02) | Autor; admin |
| Progreso de escritura (`writing_progress`) | Solo de historias públicas | Autor |
| Perfil público: nombre visible, usuario, avatar, bio | Siempre que el usuario tenga al menos una historia pública **o** ponga su perfil como público | — |
| Perfil privado: correo, rol, proveedor, fecha de último acceso | Nunca | Solo el propio usuario (admin: solo rol y estado) |
| Progreso de lectura, listas, pendientes | Nunca (salvo lista marcada `is_public`) | Solo el usuario |
| Fichas de personajes, lugares, cronologías (Fase 4) | Solo la "versión pública" que el autor publique (snapshot, D-04) | Autor |

**Reglas generales**
1. Publicar es **siempre** una acción del autor (un botón). Nada se publica como efecto secundario (hoy pasa: ver N-02).
2. Despublicar es posible siempre y es inmediato. La historia deja de verse. La conservación del progreso de lectura se considerará más adelante, según la propuesta de Gera.
3. Propuesta de Gera: conservar las historias borradas durante 30 días para que el autor pueda recuperarlas y luego eliminarlas definitivamente. Pendiente de consultar con Roger.
4. Lo que no es público no se devuelve **desde la base** (RLS). El filtro en la pantalla no cuenta como protección.

**Propuesta de Gera:** el autor puede despublicar su historia cuando quiera y volver a publicarla después. Por ahora no se conservará el lugar de lectura al volver a publicarla; esta función se considerará más adelante. Pendiente de consultar con Roger.

**Propuesta de Gera sobre borradores:** son privados, pero los administradores podrían acceder en determinadas situaciones. Las condiciones y el registro de acceso aún no están definidos; consultar con Roger. La regla de reporte abierto de la sección 4 sigue siendo solo una opción.

**Propuesta de Gera sobre perfiles:** mostrar públicamente nombre, nombre de usuario, foto y biografía; mantener privado el correo. El perfil se hace público cuando la persona publica una historia o decide hacerlo público por su cuenta. Pendiente de consultar con Roger.

**Propuesta de Gera sobre biblioteca personal:** en la primera etapa, las historias guardadas y los estantes son privados. Más adelante se evaluará permitir que cada usuario decida hacerlos públicos. Pendiente de consultar con Roger; la opción de lista pública de la tabla sigue siendo futura.

## 2. Spoilers

| Fase | Propuesta |
|---|---|
| Ahora (Kolla 1.0) | No hace falta nada: solo se publican capítulos enteros y el autor decide cuáles. |
| Fase 4 (fichas, cronologías) | El autor marca qué campos de una ficha son públicos y "desde qué capítulo" se pueden ver. El lector solo ve lo que corresponde a los capítulos públicos (ORG-04, K4-10). |
| Opcional | Etiqueta `spoiler` en comentarios/reseñas cuando existan. |

## 3. Contenido adulto

Hoy existe la etiqueta "Spicy" en los datos de ejemplo (`src/modules/biblioteca/data/books.ts`) y no hay ninguna regla.

**Propuesta mínima para publicar Kolla 1.0:**
- [ ] Campo `stories.content_rating` con valores `todo_publico` / `mayores_13` / `adulto` (por defecto `todo_publico`). Lo elige el autor al publicar.
- [ ] Las historias `adulto` **no aparecen** en la biblioteca para visitantes sin sesión ni para quien no haya confirmado ser mayor de edad en su perfil (casilla + fecha).
- [ ] La portada de una historia `adulto` se muestra difuminada hasta confirmar.
- [ ] Prohibido siempre (y motivo de baja): contenido sexual con menores, apología de violencia real, odio contra grupos protegidos, datos personales de terceros (doxxing), plagio comprobado.
- [ ] Términos y condiciones y la página de privacidad actualizados con estas reglas (texto a revisar; si el proyecto es académico, basta con revisión del equipo/tutor).

**Propuesta de Gera:** permitir contenido para adultos con una clasificación clara. Pendiente de consultar con Roger y decidir cómo se muestra y controla el acceso; las medidas de la lista anterior siguen siendo propuestas.

**Propuesta de Gera sobre visualización:** por ahora, mostrar la ficha y la portada sin difuminar, con una advertencia antes de entrar a la historia. Considerar para una actualización posterior ocultar las historias hasta confirmar la mayoría de edad. Pendiente de consultar con Roger; esta propuesta sustituye para el MVP el ocultamiento y el difuminado indicados arriba.

**Propuesta de Gera sobre clasificación:** usar inicialmente las categorías «todo público», «mayores de 13 años» y «adultos», elegidas por el autor al publicar; revisarlas más adelante. Pendiente de consultar con Roger.

## 4. Moderación

**Propuesta de Gera:** dejar la opción de reportar historias y capítulos para una actualización posterior. Pendiente de consultar con Roger; los reportes de la tabla siguiente no forman parte de su propuesta para el MVP.

**Kolla 1.0 (antes de tener panel de admin):**
- Moderación manual: un admin designado puede despublicar una historia desde el SQL Editor **con una migración/registro**, nunca editando el texto del autor.
- Correo de contacto para reportes en la página de ayuda.

**Fase 4 (K4-11, panel de administración):**
| Acción | Quién | Queda registrada |
|---|---|---|
| Reportar historia/capítulo/perfil (motivo + texto) | Cualquier usuario con sesión | Sí |
| Ocultar temporalmente (sin borrar) | Moderador | Sí, con motivo visible para el autor |
| Despublicar / borrar | Admin | Sí |
| Cambiar roles | Admin, solo por función segura del servidor | Sí |
| Ver borradores ajenos | Nadie por defecto; admin solo si hay un reporte abierto sobre esa historia | Sí |

## 5. Cómo se traduce a la base (para K2-02 / K3-03)

- `stories`: lectura pública `status = 'published' AND deleted_at IS NULL` (+ filtro `content_rating` cuando exista).
- `chapters`: lectura pública `is_published AND` historia pública.
- `profiles`: nunca abrir la tabla; crear `public_profiles` (id, display_name, username, avatar_url, bio) para la ficha (N-06).
- Admin/moderador: función `is_admin()` / `is_moderator()` en vez de leer `profiles.role` en cada política.

## 6. Para firmar en la reunión
- [ ] ¿De acuerdo con la tabla de §1? Cambios: ___
- [ ] Consultar con Roger la propuesta de Gera de aceptar contenido adulto con clasificación y definir los controles de acceso.
- [ ] Consultar con Roger el plazo de 30 días propuesto por Gera antes del borrado definitivo.
- [ ] Consultar con Roger la propuesta de Gera: que inicialmente solo Gera y Roger sean administradores y reevaluarlo más adelante.
- [ ] Anotar en el Plan Maestro §14 como decisión nueva (D-19 "Reglas de publicación").

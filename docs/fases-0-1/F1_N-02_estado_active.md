# N-02 (D-17) — ¿Las historias `active` son públicas como las `published`?

> **Estado:** APROBADA con Roger (registrada el 2026-12-23). · **Responsable:** Gera · **Fecha:** 2026-12-17
> **Bloquea:** K3-03a/K3-03b (reglas de acceso) y la publicación (checklist §D).

## 1. Lo que encontramos (verificado hoy, solo lectura)

**El estado `active` no lo pone ninguna persona: lo pone un trigger por error.**

1. En la base existe el tipo `story_status` con los valores **`{active, archived, deleted}`**. No incluye `published`.
2. El trigger `trg_chapters_after_change` (se dispara al crear/editar/borrar un capítulo) intenta poner la historia en `published` **solo si ese valor existe en el tipo `story_status`**. Como no existe, usa el primer valor del tipo: **`active`**.
3. Resultado: **cada vez que un autor guarda un capítulo publicado, su historia pasa a `active`**, aunque antes estuviera en `published` (la columna `stories.status` es `text`, no usa el tipo, así que acepta cualquier valor).
4. La app nunca escribe `active`. El interruptor de "Mis capítulos" (`capitulos.tsx:411-480`) cambia entre `published` y `draft`.

> Corrección al plan de seguridad (§S-02): decía que el trigger pone la historia en `published`. En realidad la pone en `active`.

### Qué ve cada persona hoy con una historia `active`

| Dónde | Qué pasa | Fuente |
|---|---|---|
| Base de datos (`stories`, política "Public read published_or_active stories") | **Pública**: cualquiera la puede leer por la API | catálogo |
| Vista `vw_library_books` (parche del 12-dic) | **Pública**: el filtro es `status in ('published','active')` | migración `20261212133529` |
| `writing_progress` (parche del 12-dic) | **Pública** | idem |
| Biblioteca de la app | **No aparece** (filtra `status = 'published'` en el cliente) | `biblioteca.tsx:70` |
| "Mis historias" del autor | Sale como **"Privada"** | `misHistorias.tsx:310-311` |
| "Mis capítulos" del autor | El interruptor sale en **"Borrador"** | `capitulos.tsx:503-508` |

Conteo actual (sin leer contenido): 3 `published`, **1 `active`**, 6 `draft`, 1 `deleted`.

### Los dos problemas que esto causa
- **Privacidad:** el autor ve "Privada/Borrador", pero la historia y sus capítulos publicados se pueden leer por la API. El autor cree que algo es privado y no lo es.
- **Funcional:** una historia `published` **desaparece de la biblioteca** en cuanto el autor edita un capítulo publicado (pasa a `active`). Así le pasó, muy probablemente, a la historia que hoy está en `active` (sin confirmar: no hay historial de cambios).

## 2. Opciones

| | A. `active` = privada (recomendada) | B. `active` = pública | C. Eliminar `active` |
|---|---|---|---|
| Qué significa | Solo `published` es pública. `active` se trata como borrador | `active` y `published` son sinónimos | Un solo estado público: `published` |
| Coincide con lo que ve el autor | ✅ (ya ve "Privada") | ❌ (habría que cambiar la UI) | ✅ |
| Respeta "privado por defecto; publicar es una acción explícita" (Plan Maestro §04.5) | ✅ | ❌ (publicar un capítulo publicaría la historia sin que el autor lo pida) | ✅ |
| Arregla que las historias desaparezcan de la biblioteca | Solo si se arregla también el trigger | Solo si la biblioteca también muestra `active` | ✅ junto con el trigger |
| Trabajo | Bajo | Bajo | Medio (migración de datos) |

## 3. Recomendación

**Opción A ahora + C como limpieza en K3-03.** En concreto:

1. **Decisión:** solo `published` (y `deleted_at IS NULL`) es público. Publicar la **historia** es una acción explícita del autor (el interruptor). Publicar un **capítulo** no publica la historia.
2. **Migración (K3-03a, Gera):**
   - Arreglar `trg_chapters_after_change` para que **no cambie `stories.status`** (solo debe refrescar `writing_progress`).
   - Política de `stories`, vista `vw_library_books` y política de `writing_progress`: quitar `'active'`.
   - Política de `chapters` pública: exigir `is_published` **y** historia `published` no borrada (esto también cierra T17/S-15).
3. **Datos (con respaldo previo, K0-08):** la historia que hoy está en `active` **se le pregunta al autor** o se deja en `draft`. No se pasa a `published` automáticamente (sería publicar algo sin permiso). Si el equipo sabe que el autor la quería publicada (había publicado capítulos y el interruptor estaba en "Publicado"), se puede pasar a `published`.
4. **Más adelante (opcional):** `CHECK (status in ('draft','published','deleted'))` en `stories` y borrar el tipo `story_status` sin uso.

### Riesgo de la recomendación
- La historia `active` deja de leerse por la API. En la app **no cambia nada** (ya no aparecía en la biblioteca).
- Las pruebas K0-09a tienen el caso `N02` como informativo; tras la migración su valor esperado pasa a **0**.

## 4. Decisión (aprobada con Roger, registrada el 2026-12-23)
- **Se elimina el uso del estado `active`.** Solo `published` (y no borrada) es pública. Crear o editar capítulos no cambia el estado de la historia.
- **Ediciones:** al guardar cambios en un capítulo ya publicado, los cambios se ven inmediatamente.
- **Publicación:** el autor publica la historia y cada capítulo por separado; una historia publicada puede tener capítulos visibles y otros en borrador.
- **La historia que hoy está en `active`:** pasa a borrador. Antes de la migración se verifica su estado actual. Todavía no se ha cambiado ningún dato ni la base de datos: se hace en K3-03a, con respaldo previo (K0-08).
- [x] Opción elegida: A (solo `published` es pública) + C (eliminar `active`) · Roger ☑ Gera ☑
- [x] Historia en `active`: pasa a borrador.
- [ ] Anotar la decisión en el Plan Maestro §14 (D-17 → APROBADA).

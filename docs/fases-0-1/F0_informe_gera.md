# Fases 0 y 1 — Informe de las tareas de Gera (sin copia de la base)

> **Fecha:** 2026-12-17 · **Rama:** `develov` · **Condición:** se trabajó **sin** el respaldo completo (K0-08) ni un entorno aislado. Todo lo hecho contra Supabase fue **de solo lectura** (catálogo, conteos agregados y el registro de migraciones). No se cambió ni se leyó contenido de historias ni datos personales.

## Resumen

| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| N-01 | Guardar el parche del 12-dic en el repo, con reversión | **Hecha y probada** (archivo) · reversión **sin probar** | `supabase/migrations/20261212133529_seguridad_kolla_20261211.sql` (MD5 idéntico al de Supabase) · `supabase/rollback/…down.sql` · `supabase/README.md` |
| K0-01 | Línea base técnica: `lint`, `tsc`, `build` | **Hecha y probada** | §2 |
| K0-09a | Probar el parche — lectura (T4–T8, T14, T17) | **En curso:** verificación de catálogo hecha; script de pruebas listo; **falta ejecutarlo** en entorno aislado (bloqueado por K0-08 / K3-02) | §3 · `supabase/tests/K0-09a_pruebas_lectura.sql` |
| K0-07 | Revisar Auth en el Dashboard | **En curso:** parte sin Dashboard hecha; checklist lista | `F0_K0-07_revision_auth.md` |
| K0-06 | Accesibilidad y rendimiento (axe + Lighthouse) | **Hecha** (24-dic, línea base; ver §6) | Lighthouse 12 con `npx`, sin instalar nada en el proyecto |
| N-02 | ¿`active` es público? | **Propuesta lista** para reunión | `F1_N-02_estado_active.md` |
| K1-02 | MVP de Kolla 2.0 y backlog | **Propuesta lista** para reunión | `F1_K1-02_mvp_backlog.md` |
| K1-04 | Reglas de publicación | **Propuesta lista** para reunión | `F1_K1-04_reglas_publicacion.md` |

## 1. N-01 — Parche en el repo
- Fuente: `supabase_migrations.schema_migrations`, versión `20261212133529`, nombre `seguridad_kolla_20261211` (única migración registrada en el proyecto).
- El archivo del repo y la sentencia guardada en Supabase tienen el mismo MD5 (`7ead43b722573960b89ddff989b4c954`, 10 206 bytes).
- Diferencias con lo que proponía el plan de remediación (para que nadie se confunda al leerlo):
  - `profiles`: el parche deja actualizar también `username` y `updated_at`, y permite `INSERT` de algunas columnas. **No** se creó el trigger guardia opcional.
  - `writing_progress`: además de activar RLS, se creó una política de lectura (`published`/`active` o autor).
  - Se añadió una política de dueño en `chapter_drafts` (antes denegaba todo).
  - La vista y `writing_progress` consideran públicas las historias `active` (ver N-02).

## 2. K0-01 — Línea base técnica (2026-12-17)

| Comando | Resultado |
|---|---|
| `npx tsc --noEmit` | ✅ 0 errores |
| `npm run lint` | ✅ 0 errores, **14 avisos** (variables sin usar, dependencias de hooks, un `<img>`) |
| `npm run build` (Next 15.5.27, turbopack) | ✅ Compila. 25 páginas generadas. JS compartido: 202 kB. Página más pesada: `/` (291 kB primera carga) |

Observaciones del build:
- `/test-signup` sigue en el build (se quita en K3-06).
- `/biblioteca/obra/[id]` (duplicada, K3-06) también.
- No aparece ruta `/admin`, `/dashboard` ni `/community/embajadores` (enlaces rotos, K3-07).

## 3. K0-09a — Verificación de catálogo (solo lectura)

Lo que el parche debía dejar puesto, comprobado en producción hoy:

| Comprobación | Resultado |
|---|---|
| `create_chapter`, `soft_delete_story_and_chapters`, `soft_delete_story`, `fn_refresh_writing_progress`: sin `EXECUTE` para `anon` ni `PUBLIC` | ✅ |
| `handle_auth_user_insert`: solo `postgres` y `service_role` | ✅ |
| `search_path` fijo en las 9 funciones tocadas | ✅ |
| `profiles`: `INSERT`/`UPDATE` solo por columna; `role`, `is_active`, `provider`, `password_hash` no se pueden escribir | ✅ |
| Política `public_select_published_chapters` eliminada (quedan 17 en `chapters`) | ✅ |
| RLS activo en `writing_progress`, `suggestions`, `suggestion_applies` | ✅ |
| `vw_library_books` con filtro `deleted_at IS NULL` y estados públicos | ✅ |
| `anon` sin escritura en `writing_progress` y la vista | ✅ |

Esto confirma que el parche **está aplicado**; **no** confirma que **funciona** (para eso hay que ejecutar las pruebas como cada persona). El script `supabase/tests/K0-09a_pruebas_lectura.sql` hace eso con datos falsos y `ROLLBACK`; se ejecuta en cuanto exista el entorno aislado.

### Riesgos que siguen abiertos (por diseño del plan, no son fallos del parche)
| Hallazgo | Dónde se arregla |
|---|---|
| Un capítulo publicado de una historia **borrada** se sigue viendo (política "Public read published chapters" solo mira `is_published`) | K3-03a (M7) · prueba T17 marcada como conocida |
| `anon`/`authenticated` conservan `DELETE`/`TRUNCATE` a nivel de tabla en `profiles` (RLS bloquea el `DELETE` porque no hay política; `TRUNCATE` no lo expone la API) | K3-03b (M8, higiene de grants) |
| `vw_library_books` sigue siendo *definer* (sin `security_invoker`) | K3-03b / N-06a |

## 4. Hallazgos nuevos (para la reunión)

1. **El trigger de capítulos pone las historias en `active`, no en `published`.** El tipo `story_status` es `{active, archived, deleted}`; como `published` no existe, el trigger usa `active`. Consecuencias: historias que el autor ve como "Privada" son legibles por la API, y una historia publicada desaparece de la biblioteca al editar un capítulo publicado. Corrige lo dicho en el plan de seguridad §S-02. → **N-02**.
2. **Redirección abierta en el login** (`?redirect=`): permite mandar al usuario a otro sitio después de iniciar sesión. Análisis estático, no ejecutado. → nueva tarea para la app, junto a K3-09 (ver `F0_K0-07_revision_auth.md`).
3. **Confirmación de correo desactivada** (inferido de los datos y del código). → decidir en K0-07/N-08.

## 5. Qué falta y qué lo bloquea

| Falta | Bloqueado por | Quién |
|---|---|---|
| Ejecutar `K0-09a_pruebas_lectura.sql` | Entorno aislado: K0-08 (respaldo) o K3-02 (esquema base en el repo) | Gera (cuando Roger termine K0-08) |
| Probar la reversión de N-01 | Mismo entorno aislado | Gera |
| Parte Dashboard de K0-07 | Acceso al Dashboard con la cuenta dueña | Gera / dueño del proyecto |
| Firmar N-02, K1-02, K1-04 | Reunión Roger + Gera | Ambos |

## 6. K0-06 — Línea base de accesibilidad y rendimiento (2026-12-24)

**Cómo se midió:** `npm run build` + `next start` en local (rama `feature/gera-tareas`, igual a `develov` más el arreglo N-11), con los datos públicos de la base real (solo lectura, sin sesión). Lighthouse 12 ejecutado con `npx` (no se agregó al proyecto); su categoría de accesibilidad usa las reglas de **axe-core**, así que cubre las dos herramientas. Perfil celular (red y CPU lentas simuladas) y computadora.

### Puntajes (0–100)
| Página | Rendimiento celular | Rendimiento PC | Accesibilidad | Buenas prácticas | SEO | Carga del contenido principal (LCP) celular / PC | Peso |
|---|---|---|---|---|---|---|---|
| Inicio `/` | **34** | 66 | 89 | 96 | 82 | 10,3 s / 2,0 s | 1,6 MB |
| Login | 42 | 86 | 91 | 100 | 82 | 7,0 s / 1,4 s | 0,8 MB |
| Registro | 36 | 58 | 91 | 100 | 80 | 6,8 s / 1,5 s | 0,9 MB |
| Biblioteca | **33** | 52 | 91 | 100 | 82 | 10,0 s / 2,1 s | 1,5 MB |
| Ficha de historia | 58 | 87 | 95 | 96 | 82 | 7,0 s / 1,5 s | 1,0 MB |
| Lector | 40 | 93 | 89 | 100 | 80 | 7,1 s / 1,3 s | 0,8 MB |

Sin saltos de diseño importantes (CLS ≤ 0,043 en todas). Los números de rendimiento de una medición local varían ±10 puntos entre corridas: sirven para comparar antes/después (K6-04), no como valor absoluto.

### Qué baja el rendimiento
- **JavaScript que no se usa** en cada página (ahorro estimado 1,5–2,4 s en celular) y **CSS que bloquea el dibujo** (0,7–1,7 s). En el inicio, el hilo principal trabaja ~32 s en celular simulado (animaciones de la landing). → K3-13 (animaciones) y K6-04.
- En el inicio, el elemento que tarda más en verse es el texto del título con animación de entrada (`fade-in-up`).

### Accesibilidad (reglas de axe que fallan, celular)
| Problema | Páginas | Tarea sugerida |
|---|---|---|
| **Ninguna página tiene `<title>`** (la pestaña no dice nada; también falla en SEO junto con la descripción) | Todas | Rápido: `metadata` en `src/app/layout.tsx` → K3-16 / K4-02 |
| Contraste de color insuficiente (15 elementos) | Inicio, Registro, Biblioteca | K2-03 / K4-02 |
| Botones o enlaces táctiles muy chicos o muy juntos | Inicio, Login | K4-02 |
| Títulos (`h1`, `h2`…) fuera de orden | Biblioteca, Lector | K3-15 / K4-02 |
| Lista desplegable sin etiqueta | Lector | K3-15 |
| Texto alternativo de imagen repetido | Ficha | K4-02 |

### Errores encontrados de paso
- **Imágenes rotas en el inicio:** `/ilustracion.png`, `/avatar1.jpg`, `/avatar2.jpg` no existen en `public/` (también dan 404 en producción, comprobado). Además, en local fallan las portadas de ejemplo con caracteres raros en el nombre (`☆`, `,`, `(`) en `modules/landing/assets/`; en producción no se comprobó.
- **Enlace roto:** el botón del inicio lleva a `/explore`, que no existe (404 también en producción). → K3-07.
- **Error 406 en la ficha:** la consulta del nombre del autor a `profiles` devuelve 406 sin sesión (la base no deja leer perfiles ajenos). Es la causa del "Por: —" y probablemente de los 406 de la consola. → N-06 y N-07.

Resultados completos (JSON de Lighthouse) guardados fuera del repo; se pueden volver a generar con el mismo procedimiento.

## 7. K6-04 — Primera mejora de velocidad (2026-12-26)

**Cómo se midió:** Lighthouse 12, celular simulado, compilación local, mismo equipo y mismo día. Antes: 1 corrida por página. Después: mediana de 3 (la primera, antes del último ajuste de la galería y del menú). El equipo estaba cargado y los tiempos varían bastante entre corridas; el peso del código es exacto.

| Página | Código que descarga (comprimido) | Aparece lo primero | Contenido principal (LCP) | Rendimiento | Trabajo del procesador |
|---|---|---|---|---|---|
| Inicio | 290 → 220 kB | 2,9 → 2,1 s | 12,2 → 8,3 s | 30 → 39 | 41 → 10 s |
| Biblioteca | 276 → 261 kB | 3,1 → 2,0 s | 10,9 → 10,1 s | 29 → 36 | 12 → 11 s |
| Login | 275 → 217 kB | 2,9 → 1,7 s | 9,0 → 7,6 s | 36 → 40 | 8 → 10 s |

**Qué se cambió:** el inicio se dibuja sin esperar a saber si hay sesión; las letras las sirve el propio sitio (ya no se piden a Google, y se quitaron de la lista de `next.config.js`); los menús del encabezado se animan con CSS; la galería del inicio se carga al llegar a ella y con portadas livianas; las secciones de abajo no se dibujan hasta acercarse. Se renombraron 5 portadas con caracteres raros que daban 404 en local.

**Qué falta:** en la biblioteca, el contenido principal son las portadas, que esperan a la consulta de la base; ahí y en perfil y mis historias sigue la librería de animaciones (K3-13). Los errores 400 sueltos de la consola vienen de las imágenes del inicio que no existen (`/ilustracion.png`, `/avatar1.jpg`, `/avatar2.jpg`).

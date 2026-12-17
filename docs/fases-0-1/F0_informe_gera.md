# Fases 0 y 1 — Informe de las tareas de Gera (sin copia de la base)

> **Fecha:** 2026-12-17 · **Rama:** `develov` · **Condición:** se trabajó **sin** el respaldo completo (K0-08) ni un entorno aislado. Todo lo hecho contra Supabase fue **de solo lectura** (catálogo, conteos agregados y el registro de migraciones). No se cambió ni se leyó contenido de historias ni datos personales.

## Resumen

| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| N-01 | Guardar el parche del 12-dic en el repo, con reversión | **Hecha y probada** (archivo) · reversión **sin probar** | `supabase/migrations/20261212133529_seguridad_kolla_20261211.sql` (MD5 idéntico al de Supabase) · `supabase/rollback/…down.sql` · `supabase/README.md` |
| K0-01 | Línea base técnica: `lint`, `tsc`, `build` | **Hecha y probada** | §2 |
| K0-09a | Probar el parche — lectura (T4–T8, T14, T17) | **En curso:** verificación de catálogo hecha; script de pruebas listo; **falta ejecutarlo** en entorno aislado (bloqueado por K0-08 / K3-02) | §3 · `supabase/tests/K0-09a_pruebas_lectura.sql` |
| K0-07 | Revisar Auth en el Dashboard | **En curso:** parte sin Dashboard hecha; checklist lista | `F0_K0-07_revision_auth.md` |
| K0-06 | Accesibilidad y rendimiento (axe + Lighthouse) | **Pendiente** (requiere instalar herramientas; ver §5) | — |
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
| K0-06 axe + Lighthouse | Instalar `@axe-core/cli` y `lighthouse` (dependencias de desarrollo nuevas, requieren acuerdo según D-11) | Gera |
| Firmar N-02, K1-02, K1-04 | Reunión Roger + Gera | Ambos |

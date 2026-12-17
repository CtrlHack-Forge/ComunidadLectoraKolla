# `supabase/` — cambios de base de datos versionados

Regla del plan de trabajo: **nada se cambia a mano en el Dashboard de Supabase.** Todo cambio de esquema, permisos o políticas entra por un archivo de esta carpeta, con su reversión y con respaldo previo.

| Carpeta | Qué contiene | ¿Se aplica sola? |
|---|---|---|
| `migrations/` | Migraciones en orden (`<versión>_<nombre>.sql`). Formato de la Supabase CLI. | Sí, con `supabase db push` / `supabase db reset` |
| `rollback/` | Reversión (`.down.sql`) de cada migración. | **No.** A propósito fuera de `migrations/` para que nunca se aplique por accidente |
| `tests/` | Pruebas SQL de permisos (matriz T1–T20). Solo en entorno aislado. | No |

## Migraciones

| Versión | Nombre | Qué hace | Estado en producción | Reversión |
|---|---|---|---|---|
| `20261212133529` | `seguridad_kolla_20261211` | Parche de seguridad M1–M5 del plan de remediación: funciones `SECURITY DEFINER` con chequeo de sesión/autoría y sin `EXECUTE` para `anon`; `profiles` con permisos por columna (nadie se cambia el `role`); quita la política que mostraba capítulos no publicados; la vista `vw_library_books` solo muestra historias `published`/`active` no borradas; RLS en `writing_progress`, `suggestions`, `suggestion_applies`; políticas de dueño en `chapter_drafts`; `search_path` fijo en las funciones | Aplicada el 2026-12-12 | `rollback/20261212133529_seguridad_kolla_20261211.down.sql` |

### Cómo se obtuvo el archivo (N-01, 2026-12-17)
- El SQL se copió de `supabase_migrations.schema_migrations` (la tabla donde Supabase guarda lo que aplicó), **no** se reescribió a mano.
- Verificación: el MD5 del archivo es `7ead43b722573960b89ddff989b4c954` (10 206 bytes), **idéntico** al de la sentencia guardada en Supabase.
- Además se comprobó en el catálogo (solo lectura) que todo lo que la migración pone sigue puesto en producción: grants por columna en `profiles`, `EXECUTE` revocado a `anon`/`PUBLIC`, RLS activo en las 3 tablas, la política `public_select_published_chapters` ya no existe (quedan 17 en `chapters`), la vista tiene el filtro, y `search_path` fijo en las 9 funciones. Detalle en `docs/fases-0-1/F0_informe_gera.md`.

### Sobre la reversión
- Reconstruida con las definiciones originales documentadas en `docs/db/` (rama `docs-kolla-2`, catálogo leído el 2026-11-18).
- **Reabre las vulnerabilidades** S-01, S-02, S-03, S-04, S-11 y S-12. Solo para una emergencia, con respaldo y aprobación del dueño.
- Todavía **no está probada**: probarla en el entorno aislado de K0-09 (aplicar migración → aplicar reversión → comparar catálogo con `docs/db/`).

## Pendiente (no es parte de N-01)
- **K3-02:** el esquema base completo (tablas, políticas anteriores al parche, funciones) todavía no está en `migrations/`. Hasta que exista, `supabase db reset` en local **no** puede recrear la base: esta migración asume que el esquema ya existe.
- `config.toml` de la Supabase CLI: se creará con `supabase init` cuando se arme el entorno local (K2-05).

# 04 — Privilegios y roles (verificado 2026-11-18)

## Roles relevantes (`pg_roles`)

| Rol | superuser | BYPASSRLS | login |
|---|---|---|---|
| anon | no | no | no |
| authenticated | no | no | no |
| authenticator | no | no | sí (usado por PostgREST) |
| service_role | no | **sí** | no |
| postgres | no | **sí** | sí |
| supabase_admin | sí | sí | sí |

## GRANT sobre tablas y vista (`information_schema.role_table_grants`)

Para **todas** las tablas de `public` y para `vw_library_books`, los roles `anon`, `authenticated` y `service_role` tienen:

`SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER`

- No hay GRANT a nivel de columna (todo es a nivel de tabla), por lo que **`authenticated` puede actualizar cualquier columna** de `profiles`, incluidas `role`, `is_active`, `email`, `provider`, `password_hash`.
- `anon` tiene escritura completa a nivel de privilegio SQL; **solo la RLS lo limita**. En `writing_progress`, `suggestions` y `suggestion_applies` (sin RLS) no hay ninguna limitación.
- `TRUNCATE` / `TRIGGER` / `REFERENCES` concedidos a `anon`/`authenticated` no están expuestos por la API REST (PostgREST solo mapea SELECT/INSERT/UPDATE/DELETE), pero no son necesarios: higiene/defensa en profundidad.
- GRANT para `PUBLIC` pseudo-rol sobre tablas: no aparece.

## Privilegios por defecto (`pg_default_acl`, esquema `public`)

Para objetos creados por `postgres` **y** por `supabase_admin`:
- Tablas (`r`): `arwdDxtm` (todos) para `postgres, anon, authenticated, service_role`.
- Funciones (`f`): `X` (EXECUTE) para `postgres, anon, authenticated, service_role`.
- Secuencias (`S`): `rwU` para los mismos.

**Consecuencia:** cualquier tabla o función nueva creada en `public` queda automáticamente abierta a `anon` y `authenticated` a nivel de privilegio; la seguridad depende de recordar activar RLS y revocar EXECUTE.

## EXECUTE sobre funciones de `public`

Todas las funciones (10) tienen `EXECUTE` concedido a `PUBLIC`, `anon`, `authenticated`, `service_role`, `postgres` (`proacl = {=X/postgres, postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres}`). Las tres `SECURITY DEFINER`:

| Función | Efecto del EXECUTE de `anon` |
|---|---|
| create_chapter | ejecutable vía `/rest/v1/rpc/create_chapter` (aviso del asesor 0028) |
| soft_delete_story_and_chapters | ejecutable vía `/rest/v1/rpc/soft_delete_story_and_chapters` |
| handle_auth_user_insert | listada por el asesor; es función `trigger`, PostgreSQL impide invocarla fuera de un trigger → riesgo bajo |

> **Importante para cualquier corrección:** `REVOKE EXECUTE ... FROM anon` **no basta** mientras `PUBLIC` conserve el privilegio; hay que revocar a `PUBLIC` y a `anon` y re-conceder explícitamente a los roles que lo necesiten.

## Storage
0 buckets, 0 políticas en `storage.objects`. (La app usa Cloudinary, no Supabase Storage.)

## Configuración de API (no verificada)
- Schemas expuestos por PostgREST, `db-max-rows`, GraphQL: **no consultados**. El asesor 0026/0027 indica que las 15 relaciones de `public` son visibles en el esquema GraphQL para `anon` y `authenticated`.
- `authenticator` tiene `statement_timeout=8s`, `lock_timeout=8s`, `session_preload_libraries=safeupdate` (esta última exige `WHERE` en UPDATE/DELETE).
- Hook de Auth `custom_access_token`: **no existe** función con ese nombre. Por tanto el claim `user_role` que usa la política `tags_admin_write` no lo establece ningún hook SQL (no se descartan otros mecanismos fuera de la BD).

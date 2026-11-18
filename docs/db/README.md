# Documentación del esquema — Supabase "Kolla"

- Proyecto: `qiolmvlqilnxqrbrkzux` (región us-east-1, PostgreSQL 17.6).
- Fecha de extracción: **2026-11-18**. Método: consultas **de solo lectura** (`list_tables`, `pg_catalog`, `information_schema`, `pg_policies`, `get_advisors`) vía MCP de Supabase. No se modificó nada.
- Sin datos personales ni contenido de historias en estos documentos (solo metadatos y conteos agregados).

## Índice

| Archivo | Contenido |
|---|---|
| [01_schema.md](01_schema.md) | Tablas, columnas, claves, restricciones, índices, estado de RLS |
| [02_policies.md](02_policies.md) | Inventario completo de políticas RLS (texto original) |
| [03_functions_triggers_views.md](03_functions_triggers_views.md) | Funciones, triggers y vista (definiciones originales) |
| [04_privileges.md](04_privileges.md) | GRANT / EXECUTE / roles / privilegios por defecto |
| [05_advisors.md](05_advisors.md) | Resultado de los asesores oficiales (seguridad y rendimiento) |
| [../security/KOLLA_SECURITY_REMEDIATION_PLAN.md](../security/KOLLA_SECURITY_REMEDIATION_PLAN.md) | Análisis de riesgos y propuestas de corrección (sin ejecutar) |

## Qué está verificado y qué no

| Elemento | Estado | Cómo |
|---|---|---|
| Tablas, columnas, tipos, defaults | **Verificado** | `list_tables(verbose)` |
| PK / FK / UNIQUE / CHECK | **Verificado** | `pg_constraint` |
| Índices | **Verificado** | `pg_indexes` |
| RLS habilitado / forzado por tabla, propietarios | **Verificado** | `pg_class` |
| Políticas RLS | **Verificado** (texto de `pg_policies`: `qual`/`with_check`) | `pg_policies` |
| Funciones, triggers, vista | **Verificado** (`pg_get_functiondef`, `pg_get_triggerdef`, `pg_get_viewdef`) | catálogo |
| GRANT de tablas y EXECUTE de funciones (anon / authenticated / PUBLIC / service_role) | **Verificado** | `information_schema`, `has_function_privilege`, `proacl` |
| Atributos de roles (`BYPASSRLS`) | **Verificado** | `pg_roles` |
| Buckets / políticas de Storage | **Verificado: 0 buckets, 0 políticas** | `storage.buckets`, `pg_policies` |
| Asesores Supabase (seguridad, rendimiento) | **Verificado** | `get_advisors` |
| Comportamiento real ejecutando como `anon`/`authenticated` | **NO verificado** (no se hicieron pruebas de explotación) | — |
| Configuración de Auth (proveedores, redirect URLs, confirmación de email, hooks) | **NO verificado** (solo se constató ausencia de hook SQL `custom_access_token`) | requiere Dashboard |
| Configuración de PostgREST (schemas expuestos, `db-max-rows`) | **NO verificado** (el asesor asume `public` expuesto) | requiere Dashboard |
| Edge Functions, secretos, cron | **NO verificado** | no consultado |
| Esquemas `auth`/`storage` internos | No documentados (gestionados por Supabase) | — |
| `list_migrations` | **Verificado: vacío** (el esquema nunca se versionó) | MCP |

## Notas sobre fidelidad

- Las definiciones de funciones/vista se copian de `pg_get_functiondef` / `pg_get_viewdef` **sin reformatear la lógica**. Una única normalización: los cuerpos originales usan fin de línea `\r\n` (CRLF) y aquí se muestran con `\n`; el contenido es idéntico.
- Las políticas se transcriben desde `pg_policies`; `{public}` significa que aplican a cualquier rol (incluido `anon`).
- Objetos **no** encontrados: no hay tipos enum en columnas (aunque existe el tipo `story_status`, `stories.status` es `text`), no hay vistas materializadas, no hay extensiones críticas (`pg_graphql`, `pgcrypto`, `uuid-ossp`, `supabase_vault`, `pg_stat_statements`, `plpgsql`).

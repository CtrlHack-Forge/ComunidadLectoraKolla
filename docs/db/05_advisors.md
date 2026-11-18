# 05 — Asesores oficiales de Supabase (ejecutados 2026-11-18, solo lectura)

Fuente: `get_advisors` (security y performance). Resumen sin contenido de usuarios.

## Seguridad

| Lint | Nivel | Hallazgo |
|---|---|---|
| 0010 security_definer_view | **ERROR** | `public.vw_library_books` es SECURITY DEFINER |
| 0013 rls_disabled_in_public | **ERROR** | `writing_progress`, `suggestions`, `suggestion_applies` sin RLS |
| 0028 anon_security_definer_function_executable | WARN | `create_chapter`, `handle_auth_user_insert`, `soft_delete_story_and_chapters` ejecutables por `anon` vía REST |
| 0029 authenticated_security_definer_function_executable | WARN | las mismas 3, para `authenticated` |
| 0011 function_search_path_mutable | WARN | 9 funciones: soft_delete_story, trg_chapters_after_change, prevent_writing_progress_for_deleted_story, soft_delete_story_and_chapters, trg_generate_story_slug, create_chapter, fn_refresh_writing_progress, fn_generate_slug, trg_stories_set_slug |
| 0026 pg_graphql_anon_table_exposed | WARN | 15 objetos visibles en GraphQL para `anon` |
| 0027 pg_graphql_authenticated_table_exposed | WARN | 15 objetos visibles en GraphQL para `authenticated` |
| auth_leaked_password_protection | WARN | Protección contra contraseñas filtradas (HIBP) **desactivada** |
| 0008 rls_enabled_no_policy | INFO | `chapter_drafts` con RLS y sin políticas |

## Rendimiento

| Lint | Nivel | Hallazgo |
|---|---|---|
| 0003 auth_rls_initplan | WARN | 39 políticas llaman `auth.uid()`/`current_setting()` sin `(select ...)` |
| 0006 multiple_permissive_policies | WARN | 32 combinaciones (chapters: 11 políticas SELECT permisivas para `anon`; stories: 4; tags; story_tags; notifications) |
| 0001 unindexed_foreign_keys | INFO | 7 FK sin índice (ver 01_schema.md) |
| 0005 unused_index | INFO | 17 índices nunca usados (la BD tiene muy poco tráfico/datos) |

## Qué NO cubren los asesores (verificado por análisis propio en el plan de remediación)
No detectan: columnas privilegiadas actualizables (S-01), la lógica de `public_select_published_chapters` (S-02), la validación `owner_id <> auth.uid()` evaluada a NULL para `anon` (S-03b), ni el contenido expuesto por la vista (S-11).

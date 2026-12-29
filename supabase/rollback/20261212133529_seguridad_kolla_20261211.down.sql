-- =============================================================================
-- REVERSIÓN (down) de supabase/migrations/20261212133529_seguridad_kolla_20261211.sql
-- Tarea N-01 · Plan de trabajo Kolla
--
-- ⚠️  ESTE SCRIPT VUELVE A ABRIR LAS VULNERABILIDADES S-01, S-02, S-03, S-04,
--     S-11 y S-12 (ver docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md).
--     Úsalo SOLO si el parche rompe algo en producción y no hay otro arreglo,
--     con respaldo previo y aprobación del dueño del proyecto.
--
-- Está fuera de supabase/migrations/ a propósito: así `supabase db push` /
-- `supabase db reset` nunca lo aplican por accidente.
--
-- Fuente de las definiciones originales: docs/db/02_policies.md,
-- docs/db/03_functions_triggers_views.md y docs/db/04_privileges.md
-- (catálogo leído el 2026-11-18, rama docs-kolla-2).
--
-- Se ejecuta en una sola transacción: si algo falla, no se aplica nada.
-- NO probado todavía: probarlo en el entorno aislado de K0-09 antes de
-- necesitarlo de verdad.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Funciones: restaurar search_path original (sin valor fijo) y EXECUTE
-- ---------------------------------------------------------------------------
alter function public.soft_delete_story(uuid)                      reset search_path;
alter function public.trg_chapters_after_change()                  reset search_path;
alter function public.prevent_writing_progress_for_deleted_story() reset search_path;
alter function public.trg_generate_story_slug()                    reset search_path;
alter function public.trg_stories_set_slug()                       reset search_path;
alter function public.fn_generate_slug(text)                       reset search_path;
grant execute on function public.soft_delete_story(uuid) to public, anon;

-- ---------------------------------------------------------------------------
-- 2. Vista vw_library_books: definición original (sin WHERE) y grants
-- ---------------------------------------------------------------------------
create or replace view public.vw_library_books as
 SELECT s.id AS story_id,
    s.title,
    s.slug,
    s.description,
    s.cover_url,
    s.status,
    s.created_at,
    s.updated_at,
    p.id AS author_id,
    COALESCE(p.display_name, p.username, (p.id)::text) AS author_name,
    p.username AS author_username,
    p.avatar_url AS author_avatar,
    COALESCE(allc.total, (0)::bigint) AS total_chapters,
    COALESCE(pubc.published, (0)::bigint) AS published_chapters,
    COALESCE(draftc.drafts, (0)::bigint) AS draft_chapters,
        CASE
            WHEN (COALESCE(allc.total, (0)::bigint) = 0) THEN (0)::numeric
            ELSE round((((COALESCE(pubc.published, (0)::bigint))::numeric / (allc.total)::numeric) * (100)::numeric), 2)
        END AS publication_percentage,
    (((((COALESCE(pubc.published, (0)::bigint) || ' publicados de '::text) || COALESCE(allc.total, (0)::bigint)) || ' ('::text) || (COALESCE(
        CASE
            WHEN (COALESCE(allc.total, (0)::bigint) = 0) THEN (0)::numeric
            ELSE floor((((COALESCE(pubc.published, (0)::bigint))::numeric / (allc.total)::numeric) * (100)::numeric))
        END, (0)::numeric))::text) || '%)'::text) AS publication_summary,
    COALESCE(genres.genres_list, ''::text) AS genres,
    COALESCE(tags.tags_list, ''::text) AS tags,
    wp.percentage AS writing_percentage,
    wp.updated_at AS writing_progress_updated_at,
    lastpub.last_published_at,
    lastpub.last_published_title
   FROM ((((((((stories s
     LEFT JOIN profiles p ON ((p.id = s.author_id)))
     LEFT JOIN ( SELECT chapters.story_id,
            count(*) AS total
           FROM chapters
          GROUP BY chapters.story_id) allc ON ((allc.story_id = s.id)))
     LEFT JOIN ( SELECT chapters.story_id,
            count(*) AS published
           FROM chapters
          WHERE (chapters.is_published = true)
          GROUP BY chapters.story_id) pubc ON ((pubc.story_id = s.id)))
     LEFT JOIN ( SELECT chapters.story_id,
            count(*) AS drafts
           FROM chapters
          WHERE (chapters.is_published = false)
          GROUP BY chapters.story_id) draftc ON ((draftc.story_id = s.id)))
     LEFT JOIN ( SELECT st.story_id,
            string_agg(t.name, ', '::text ORDER BY t.name) FILTER (WHERE (t.type = 'genre'::text)) AS genres_list
           FROM (story_tags st
             JOIN tags t ON ((t.id = st.tag_id)))
          GROUP BY st.story_id) genres ON ((genres.story_id = s.id)))
     LEFT JOIN ( SELECT st.story_id,
            string_agg(t.name, ', '::text ORDER BY t.name) FILTER (WHERE (t.type = 'tag'::text)) AS tags_list
           FROM (story_tags st
             JOIN tags t ON ((t.id = st.tag_id)))
          GROUP BY st.story_id) tags ON ((tags.story_id = s.id)))
     LEFT JOIN ( SELECT chapters.story_id,
            max(chapters.published_at) AS last_published_at,
            (array_agg(chapters.title ORDER BY chapters.published_at DESC))[1] AS last_published_title
           FROM chapters
          WHERE (chapters.is_published = true)
          GROUP BY chapters.story_id) lastpub ON ((lastpub.story_id = s.id)))
     LEFT JOIN writing_progress wp ON ((wp.story_id = s.id)));

grant insert, update, delete, truncate on public.vw_library_books to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. chapters: recrear la política #12 (la que filtraba borradores)
-- ---------------------------------------------------------------------------
create policy "public_select_published_chapters" on public.chapters
  for select to public
  using (exists (select 1 from stories s
                 where s.id = chapters.story_id and s.status = 'published'::text));

-- ---------------------------------------------------------------------------
-- 4. profiles: volver a privilegios a nivel de tabla
--    (quitar los grants por columna antes de dar el de tabla)
-- ---------------------------------------------------------------------------
revoke insert (id, email, username, display_name, avatar_url, bio) on public.profiles from authenticated;
revoke update (username, display_name, avatar_url, bio, updated_at) on public.profiles from authenticated;
grant insert, update on public.profiles to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. suggestion_applies / suggestions / chapter_drafts
-- ---------------------------------------------------------------------------
drop policy if exists suggestion_applies_owner_all on public.suggestion_applies;
alter table public.suggestion_applies disable row level security;
grant all on public.suggestion_applies to anon;
grant truncate on public.suggestion_applies to authenticated;

drop policy if exists suggestions_owner_all on public.suggestions;
alter table public.suggestions disable row level security;
grant all on public.suggestions to anon;
grant truncate on public.suggestions to authenticated;

-- chapter_drafts tenía RLS + FORCE sin políticas (denegaba todo a clientes).
drop policy if exists chapter_drafts_owner_all on public.chapter_drafts;
grant all on public.chapter_drafts to anon;

-- ---------------------------------------------------------------------------
-- 6. writing_progress
-- ---------------------------------------------------------------------------
drop policy if exists writing_progress_select_visible on public.writing_progress;
alter table public.writing_progress disable row level security;
grant insert, update, delete, truncate on public.writing_progress to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 7. fn_refresh_writing_progress: volver a SECURITY INVOKER, sin search_path
-- ---------------------------------------------------------------------------
alter function public.fn_refresh_writing_progress(uuid) security invoker;
alter function public.fn_refresh_writing_progress(uuid) reset search_path;
grant execute on function public.fn_refresh_writing_progress(uuid) to public, anon;

-- ---------------------------------------------------------------------------
-- 8. handle_auth_user_insert: EXECUTE original
-- ---------------------------------------------------------------------------
grant execute on function public.handle_auth_user_insert() to public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 9. create_chapter: definición original (sin search_path ni chequeo de sesión)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_chapter(p_story_id uuid, p_title text, p_content text, p_chapter_number integer DEFAULT NULL::integer, p_is_published boolean DEFAULT false)
 RETURNS TABLE(created_id uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
  owner_id uuid;
  new_id uuid := gen_random_uuid();
BEGIN
  -- Buscar la story y su autor
  SELECT author_id INTO owner_id FROM public.stories WHERE id = p_story_id;
  IF owner_id IS NULL THEN
    RAISE EXCEPTION 'Story % not found', p_story_id;
  END IF;

  -- Comprobar que quien llama es el autor (según auth.uid())
  IF owner_id <> auth.uid() THEN
    RAISE EXCEPTION 'Forbidden: you are not the author of the story';
  END IF;

  -- Insertar capítulo
  INSERT INTO public.chapters (id, story_id, title, content, chapter_number, is_published, created_at, updated_at)
  VALUES (new_id, p_story_id, p_title, p_content, p_chapter_number, p_is_published, now(), now());

  RETURN QUERY SELECT new_id;
END;
$function$;
-- CREATE OR REPLACE conserva el SET search_path puesto por el parche: quitarlo.
alter function public.create_chapter(uuid, text, text, integer, boolean) reset search_path;
grant execute on function public.create_chapter(uuid, text, text, integer, boolean) to public, anon;

-- ---------------------------------------------------------------------------
-- 10. soft_delete_story_and_chapters: definición original
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.soft_delete_story_and_chapters(p_story_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
declare
  has_chapters boolean;
  has_deleted_at boolean;
  has_status boolean;
begin
  has_chapters := to_regclass('public.chapters') is not null;

  if has_chapters then
    select exists(
      select 1
      from information_schema.columns
      where table_schema = 'public' and table_name = 'chapters' and column_name = 'deleted_at'
    ) into has_deleted_at;

    select exists(
      select 1
      from information_schema.columns
      where table_schema = 'public' and table_name = 'chapters' and column_name = 'status'
    ) into has_status;

    if has_deleted_at and has_status then
      update public.chapters
      set deleted_at = now(), updated_at = now(), status = 'deleted'
      where story_id = p_story_id and deleted_at is null;
    elsif has_deleted_at then
      update public.chapters
      set deleted_at = now(), updated_at = now()
      where story_id = p_story_id and deleted_at is null;
    elsif has_status then
      update public.chapters
      set status = 'deleted', updated_at = now()
      where story_id = p_story_id;
    else
      -- no hay columnas relevantes en chapters, no hacemos nada
      perform 1;
    end if;
  end if;

  -- Actualizar la historia (se asume que stories tiene deleted_at)
  update public.stories
  set deleted_at = now(), updated_at = now(), status = 'deleted'
  where id = p_story_id;
end;
$function$;
alter function public.soft_delete_story_and_chapters(uuid) reset search_path;
grant execute on function public.soft_delete_story_and_chapters(uuid) to public, anon;

-- ---------------------------------------------------------------------------
-- 11. Quitar el registro de la migración para que el historial coincida
-- ---------------------------------------------------------------------------
delete from supabase_migrations.schema_migrations where version = '20261212133529';

commit;

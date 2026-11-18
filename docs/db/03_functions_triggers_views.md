# 03 — Funciones, triggers y vista (definiciones originales, 2026-11-18)

Origen: `pg_get_functiondef`, `pg_get_triggerdef`, `pg_get_viewdef`. Solo se normalizó `\r\n` → `\n`. Propietario de todo: `postgres`.

## Tabla resumen

| Función | Retorna | SECURITY DEFINER | search_path fijo | EXECUTE anon / authenticated / PUBLIC |
|---|---|---|---|---|
| create_chapter(uuid,text,text,int,bool) | TABLE(created_id uuid) | **Sí** | **No** | ✅ / ✅ / ✅ |
| soft_delete_story_and_chapters(uuid) | void | **Sí** | **No** | ✅ / ✅ / ✅ |
| handle_auth_user_insert() | trigger | **Sí** | Sí (`public, pg_catalog`) | ✅ / ✅ / ✅ |
| soft_delete_story(uuid) | void | No | No | ✅ / ✅ / ✅ |
| fn_refresh_writing_progress(uuid) | void | No | No | ✅ / ✅ / ✅ |
| fn_generate_slug(text) | text (IMMUTABLE) | No | No | ✅ / ✅ / ✅ |
| trg_chapters_after_change() | trigger | No | No | ✅ / ✅ / ✅ |
| prevent_writing_progress_for_deleted_story() | trigger | No | No | ✅ / ✅ / ✅ |
| trg_generate_story_slug() | trigger | No | No | ✅ / ✅ / ✅ |
| trg_stories_set_slug() | trigger | No | No | ✅ / ✅ / ✅ |

`proacl` idéntico en todas: `{=X/postgres, postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres}` → el pseudo-rol **PUBLIC** tiene EXECUTE (valor por defecto de PostgreSQL).

## Triggers

| Trigger | Tabla | Momento | Función |
|---|---|---|---|
| on_auth_user_created | auth.users | AFTER INSERT, FOR EACH ROW | handle_auth_user_insert() |
| trigger_story_slug | public.stories | BEFORE INSERT | trg_generate_story_slug() |
| chapters_after_change_trigger | public.chapters | AFTER INSERT OR DELETE OR UPDATE | trg_chapters_after_change() |
| trg_prevent_wp_deleted | public.writing_progress | BEFORE INSERT OR UPDATE | prevent_writing_progress_for_deleted_story() |

`trg_stories_set_slug()` existe pero **no** está enlazada a ningún trigger (código muerto probable; duplica a `trg_generate_story_slug`).
No hay triggers sobre `profiles` (nada protege `role`).

## Definiciones

### create_chapter
```sql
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
$function$
```

### soft_delete_story_and_chapters
```sql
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
$function$
```

### soft_delete_story
```sql
CREATE OR REPLACE FUNCTION public.soft_delete_story(_story_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
BEGIN
  UPDATE stories
  SET status = 'deleted', deleted_at = now()
  WHERE id = _story_id;
END;
$function$
```

### handle_auth_user_insert (trigger en auth.users)
```sql
CREATE OR REPLACE FUNCTION public.handle_auth_user_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_catalog'
AS $function$
DECLARE
  v_id uuid := NEW.id;
  v_email text := COALESCE(NEW.email, '');
  v_display_name text := COALESCE(NEW.raw_user_meta_data->>'full_name', v_email);
  v_preferred text := COALESCE(NEW.raw_user_meta_data->>'preferred_username', split_part(v_email, '@', 1));
  v_username text;
  v_provider text := COALESCE(NEW.raw_app_meta_data->>'provider', COALESCE(NEW.raw_user_meta_data->>'provider', ''));
  v_provider_id text := COALESCE(NEW.raw_user_meta_data->>'provider_id', NEW.raw_app_meta_data->>'provider_id', NULL);
BEGIN
  -- si ya existe profile con ese id, no hacemos nada
  IF EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_id) THEN
    RETURN NEW;
  END IF;

  -- normalizar username
  v_username := lower(regexp_replace(COALESCE(v_preferred, ''), '[^a-z0-9_\\.]', '', 'g'));
  IF v_username = '' THEN
    v_username := lower(regexp_replace(split_part(v_email, '@', 1), '[^a-z0-9_\\.]', '', 'g'));
  END IF;
  IF length(v_username) > 30 THEN
    v_username := substr(v_username, 1, 30);
  END IF;

  BEGIN
    INSERT INTO public.profiles (id, email, display_name, username, provider, provider_id, created_at)
    VALUES (
      v_id,
      NULLIF(trim(v_email), ''),
      NULLIF(trim(v_display_name), ''),
      NULLIF(v_username, ''),
      NULLIF(v_provider, 'email'),
      v_provider_id,
      now()
    )
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION
    WHEN unique_violation THEN
      RAISE NOTICE 'handle_auth_user_insert: unique_violation for id % - %', v_id, SQLERRM;
      RETURN NEW;
    WHEN others THEN
      RAISE NOTICE 'handle_auth_user_insert: other error for id % - %', v_id, SQLERRM;
      RETURN NEW;
  END;

  RETURN NEW;
END;
$function$
```
Nota: el rol del perfil nuevo queda con el *default* `'reader'`; **no** usa `raw_user_meta_data->>'role'` (el campo `role` enviado en el registro desde el cliente se ignora aquí).

### trg_chapters_after_change
```sql
CREATE OR REPLACE FUNCTION public.trg_chapters_after_change()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  rec_row record;
  enum_vals text[];
  desired_status text := 'published';
  fallback_status text;
  should_set_status boolean := false;
BEGIN
  -- Para cada operación
  IF TG_OP = 'DELETE' THEN
    rec_row := OLD;
  ELSE
    rec_row := NEW;
  END IF;

  -- llamada original
  PERFORM fn_refresh_writing_progress(COALESCE(NEW.story_id, OLD.story_id));

  -- sin story_id = no tocar status
  IF rec_row IS NULL OR rec_row.story_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- solo tocar status si el capítulo está marcado como publicado
  IF rec_row.is_published = true THEN
    should_set_status := true;
  END IF;

  IF should_set_status THEN
    -- obtener los valores del enum story_status
    SELECT array_agg(e.enumlabel ORDER BY e.enumsortorder)
    INTO enum_vals
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'story_status';

    -- fallback seguro
    fallback_status := COALESCE(enum_vals[1], 'draft');

    -- escribir estado solo si existe el literal
    IF desired_status = ANY(enum_vals) THEN
      UPDATE public.stories
      SET status = desired_status
      WHERE id = rec_row.story_id;
    ELSE
      UPDATE public.stories
      SET status = fallback_status
      WHERE id = rec_row.story_id;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$function$
```
**Implicación:** al publicar (o modificar) **cualquier** capítulo con `is_published = true`, la historia pasa a `status = 'published'`. Por tanto el estado `published` de la historia se alcanza en el flujo normal, y es lo que activa la política `public_select_published_chapters` (ver S-02). El trigger corre con los derechos de quien escribe (no es SECURITY DEFINER): activar RLS en `writing_progress` sin ajustar esta cadena lo rompería.

### fn_refresh_writing_progress
```sql
CREATE OR REPLACE FUNCTION public.fn_refresh_writing_progress(p_story_id uuid)
 RETURNS void
 LANGUAGE plpgsql
AS $function$
DECLARE
  v_total int := 0;
  v_published int := 0;
  v_drafts int := 0;
BEGIN
  -- total chapters
  SELECT COUNT(*) 
    INTO v_total
  FROM chapters
  WHERE story_id = p_story_id;

  -- published chapters
  SELECT COUNT(*) 
    INTO v_published
  FROM chapters
  WHERE story_id = p_story_id
    AND is_published = true;

  -- draft/unpublished chapters
  SELECT COUNT(*) 
    INTO v_drafts
  FROM chapters
  WHERE story_id = p_story_id
    AND (is_published = false OR is_published IS NULL);

  -- insert or update
  INSERT INTO writing_progress (
      story_id,
      total_chapters,
      published_chapters,
      draft_chapters,
      percentage,
      updated_at
  )
  VALUES (
      p_story_id,
      v_total,
      v_published,
      v_drafts,
      CASE 
        WHEN v_total = 0 THEN 0
        ELSE ROUND((v_published::numeric / v_total::numeric) * 100, 2)
      END,
      now()
  )
  ON CONFLICT (story_id)
  DO UPDATE SET
      total_chapters = EXCLUDED.total_chapters,
      published_chapters = EXCLUDED.published_chapters,
      draft_chapters = EXCLUDED.draft_chapters,
      percentage = EXCLUDED.percentage,
      updated_at = now();
END;
$function$
```

### prevent_writing_progress_for_deleted_story
```sql
CREATE OR REPLACE FUNCTION public.prevent_writing_progress_for_deleted_story()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
DECLARE
  s_status_text text;
BEGIN
  -- leer el status como texto para evitar casts a enum que pueden fallar
  SELECT status::text INTO s_status_text
  FROM stories
  WHERE id = NEW.story_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'story % does not exist', NEW.story_id;
  END IF;

  -- si está marcada como 'deleted' bloqueamos
  IF s_status_text = 'deleted' THEN
    RAISE EXCEPTION 'cannot insert/update writing_progress for deleted story %', NEW.story_id;
  END IF;

  RETURN NEW;
END;
$function$
```

### trg_generate_story_slug / trg_stories_set_slug / fn_generate_slug
```sql
CREATE OR REPLACE FUNCTION public.trg_generate_story_slug()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := lower(regexp_replace(NEW.title, '[^a-zA-Z0-9]+', '-', 'g'))
                || '-' || substring(gen_random_uuid()::text,1,8);
  END IF;
  RETURN NEW;
END;
$function$

CREATE OR REPLACE FUNCTION public.trg_stories_set_slug()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := fn_generate_slug(NEW.title) || '-' || substring(gen_random_uuid()::text,1,8);
  END IF;
  RETURN NEW;
END;
$function$

CREATE OR REPLACE FUNCTION public.fn_generate_slug(text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  SELECT lower(regexp_replace($1, '[^a-zA-Z0-9]+', '-', 'g'));
$function$
```

## Vista `public.vw_library_books`

Propietario `postgres`, **sin** `security_invoker` (comportamiento SECURITY DEFINER: se evalúa con los privilegios del propietario y por tanto **ignora la RLS** de las tablas subyacentes). **No tiene cláusula WHERE.**

```sql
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
```

## Dependencias entre objetos

```
auth.users ──trigger──▶ handle_auth_user_insert ──▶ profiles
stories ──BEFORE INSERT──▶ trg_generate_story_slug
chapters ──AFTER I/U/D──▶ trg_chapters_after_change ─┬─▶ fn_refresh_writing_progress ─▶ writing_progress ─(BEFORE I/U)▶ prevent_writing_progress_for_deleted_story ─▶ stories
                                                     └─▶ UPDATE stories.status = 'published'
vw_library_books ◀── stories, profiles, chapters, story_tags, tags, writing_progress   (lee como propietario)
Políticas: chapters/stories/notifications ◀── profiles.role ; chapters/story_tags ◀── stories.author_id ; chapters(#12) ◀── stories.status
App (src): rpc soft_delete_story_and_chapters (misHistorias.tsx:236) ; vista (biblioteca.tsx:68)
App NO usa: create_chapter, soft_delete_story, fn_refresh_writing_progress
```

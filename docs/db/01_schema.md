# 01 — Esquema `public` (verificado 2026-11-18)

Todos los objetos pertenecen a `postgres`. Conteos de filas: solo agregados, sin contenido.

## Estado de RLS por objeto

| Objeto | Tipo | RLS | FORCE RLS | Filas |
|---|---|---|---|---|
| chapter_drafts | tabla | ✅ | ✅ | 0 |
| chapters | tabla | ✅ | ✅ | 11 |
| notifications | tabla | ✅ | ❌ | 0 |
| pending_reads | tabla | ✅ | ❌ | 0 |
| profiles | tabla | ✅ | ❌ | 8 |
| reading_list_items | tabla | ✅ | ❌ | 0 |
| reading_lists | tabla | ✅ | ❌ | 0 |
| reading_progress | tabla | ✅ | ✅ | 5 |
| stories | tabla | ✅ | ✅ | 11 |
| story_tags | tabla | ✅ | ❌ | 11 |
| tags | tabla | ✅ | ❌ | 26 |
| **suggestion_applies** | tabla | **❌** | ❌ | 0 |
| **suggestions** | tabla | **❌** | ❌ | 0 |
| **writing_progress** | tabla | **❌** | ❌ | 6 |
| vw_library_books | vista (sin `reloptions`, propietario postgres) | n/a | n/a | 11 |

> `postgres` tiene `BYPASSRLS`: `FORCE ROW LEVEL SECURITY` **no** limita a funciones `SECURITY DEFINER` propiedad de `postgres`.

## Tablas y columnas

Formato: `columna tipo [null] [default]`.

### profiles (PK `id`)
`id uuid default auth.uid()` · `username text null UNIQUE` · `display_name text null` · `email text null UNIQUE` · `avatar_url text null` · `bio text null` · `role text null default 'reader'` · `provider text null` · `provider_id text null` · `password_hash text null` · `is_active bool null default true` · `last_login timestamptz null` · `created_at timestamptz null default now()` · `updated_at timestamptz null default now()`

### stories (PK `id`)
`id uuid default gen_random_uuid()` · `author_id uuid` → profiles(id) CASCADE · `title text` · `description text null` · `status text null default 'draft'` · `created_at/updated_at timestamptz default now()` · `slug text null UNIQUE (índice)` · `cover_url text null` · `deleted_at timestamptz null`

### chapters (PK `id`)
`id uuid default gen_random_uuid()` · `story_id uuid` → stories(id) CASCADE · `title text null` · `content text null` · `chapter_number int null` · `is_published bool null default false` · `created_at/updated_at timestamptz default now()` · `published_at timestamptz null` · `summary text null`
(No tiene `deleted_at` ni `status`.)

### tags (PK `id`)
`id uuid default gen_random_uuid()` · `name text` · `type text null default 'tag'` — índice único `lower(name), type`.

### story_tags (PK `story_id, tag_id`)
`story_id` → stories CASCADE · `tag_id` → tags CASCADE.

### reading_progress (PK `user_id, story_id`)
`user_id` → profiles CASCADE · `story_id` → stories CASCADE · `chapter_id uuid null` (sin FK) · `percentage numeric null` · `updated_at timestamptz default now()`

### writing_progress (PK `story_id`)
`story_id` → stories CASCADE · `total_chapters int default 0` · `published_chapters int default 0` · `draft_chapters int default 0` · `percentage numeric default 0` · `updated_at timestamptz default now()`

### chapter_drafts (PK `id`)
`chapter_id uuid null` → chapters CASCADE · `author_id` → profiles CASCADE · `title`, `content text null` · `base_version bigint default 0` · `status text default 'editing'` · timestamps.

### suggestions (PK `id`) — sin RLS
`draft_id` → chapter_drafts CASCADE · `creator_id` → profiles · `created_by_system bool default false` · `kind text` · `range_start/range_end int` · `original_text`, `suggestion_text text` · `diff jsonb` · `score real` · `state text default 'pending'` · `reviewer_id` → profiles · `reviewed_at` · `metadata jsonb` · `created_at`.

### suggestion_applies (PK `id`) — sin RLS
`suggestion_id` → suggestions · `applied_by` → profiles · `applied_at` · `before_snapshot`, `after_snapshot text`.

### reading_lists (PK `id`) / reading_list_items (PK `list_id, story_id, chapter_key`)
lists: `owner_id` → profiles CASCADE · `name` · `description` · `is_public bool default false` · timestamps.
items: `list_id` → reading_lists CASCADE · `story_id` (sin FK) · `chapter_id` (sin FK) · `chapter_key text GENERATED = COALESCE(chapter_id::text,'__NULL__')` · `position int default 0` · `added_at`.

### pending_reads (PK `id`)
`user_id` → profiles CASCADE · `story_id`, `chapter_id` (sin FK) · `note` · `status default 'pending'` · timestamps.

### notifications (PK `id`)
`user_id` → profiles CASCADE · `title`, `message` · `type default 'info'` CHECK ∈ (info, success, warning, error) · `read bool default false` · `created_at`.

## Claves foráneas

| Tabla.columna | → | ON DELETE |
|---|---|---|
| chapter_drafts.author_id | profiles(id) | CASCADE |
| chapter_drafts.chapter_id | chapters(id) | CASCADE |
| chapters.story_id | stories(id) | CASCADE |
| notifications.user_id | profiles(id) | CASCADE |
| pending_reads.user_id | profiles(id) | CASCADE |
| reading_list_items.list_id | reading_lists(id) | CASCADE |
| reading_lists.owner_id | profiles(id) | CASCADE |
| reading_progress.story_id / user_id | stories / profiles | CASCADE |
| stories.author_id | profiles(id) | CASCADE |
| story_tags.story_id / tag_id | stories / tags | CASCADE |
| suggestion_applies.applied_by | profiles(id) | NO ACTION |
| suggestion_applies.suggestion_id | suggestions(id) | NO ACTION |
| suggestions.creator_id / reviewer_id | profiles(id) | NO ACTION |
| suggestions.draft_id | chapter_drafts(id) | CASCADE |
| writing_progress.story_id | stories(id) | CASCADE |

> **Observaciones:** `profiles.id` **no** tiene FK a `auth.users` (2 perfiles de prueba existen sin usuario Auth). El borrado de un perfil elimina en cascada sus historias y capítulos.

## Índices (excluyendo PK)

| Tabla | Índice |
|---|---|
| chapter_drafts | idx_chapter_drafts_author(author_id), idx_chapter_drafts_chapter(chapter_id) |
| notifications | idx_notifications_created_at(created_at DESC), idx_notifications_read(read), idx_notifications_user_id(user_id) |
| pending_reads | idx_pending_reads_status(status), idx_pending_reads_user(user_id) |
| profiles | profiles_email_key UNIQUE(email), profiles_username_key UNIQUE(username), idx_profiles_email, idx_profiles_username (duplican a los UNIQUE) |
| reading_list_items | idx_list_items_list(list_id), idx_list_items_story(story_id) |
| reading_lists | idx_reading_lists_owner(owner_id) |
| reading_progress | idx_progress_user(user_id) |
| stories | idx_stories_status(status), stories_slug_key UNIQUE(slug) |
| suggestion_applies | idx_suggestion_applies_suggestion(suggestion_id) |
| suggestions | idx_suggestions_draft(draft_id), idx_suggestions_state(state) |
| tags | ux_tags_name_type_lower UNIQUE(lower(name), type) |

Sin índice de cobertura en FK (aviso de rendimiento): `chapters.story_id`, `reading_progress.story_id`, `stories.author_id`, `story_tags.tag_id`, `suggestion_applies.applied_by`, `suggestions.creator_id`, `suggestions.reviewer_id`.

## Extensiones
`plpgsql, pg_stat_statements, uuid-ossp, pgcrypto, supabase_vault, pg_graphql`. Storage: 0 buckets, 0 políticas.

## Distribución (agregados)
- `profiles.role`: reader=6, user=1, admin=1. Ninguno de los roles `admin`/`moderator` corresponde a un usuario Auth real (el único `admin` es un perfil *seed* sin usuario Auth).
- `stories.status`: draft=6, published=3, active=1, deleted=1.
- Capítulos no publicados pertenecientes a historias `published`: 2 (en 1 historia).
- Capítulos publicados en historias no publicadas/borradas: 0.
- `vw_library_books`: 11 filas, de las cuales 7 son historias `draft`/`deleted`.

# 02 — Políticas RLS (texto original de `pg_policies`, 2026-11-18)

Todas las políticas son **PERMISSIVE** (valor por defecto; `pg_policies` las listó sin `RESTRICTIVE`). Las permisivas del mismo comando y rol se combinan con **OR**: basta que una permita la fila.
`{public}` = cualquier rol (incluye `anon`). Total: **51 políticas** en 10 tablas (chapters 18, stories 6, tags 5, pending_reads 4, reading_lists 4, profiles 3, story_tags 3, reading_progress 3, reading_list_items 3, notifications 2).

## chapters (18 políticas; 12 de ellas SELECT; RLS + FORCE)

| # | Política | Cmd | Roles | USING / WITH CHECK (original) | Efecto |
|---|---|---|---|---|---|
| 1 | Author read own chapters | SELECT | public | `auth.uid() = (SELECT stories.author_id FROM stories WHERE stories.id = chapters.story_id)` | autor |
| 2 | Public read published chapters | SELECT | public | `is_published = true` | público: solo publicados |
| 3 | author_can_see_unpublished_chapters | SELECT | public | `EXISTS (SELECT 1 FROM stories WHERE stories.id = chapters.story_id AND stories.author_id = auth.uid())` | autor (dup.) |
| 4 | author_select_own_chapters | SELECT | public | `EXISTS (SELECT 1 FROM stories s WHERE s.id = chapters.story_id AND s.author_id = auth.uid())` | autor (dup.) |
| 5 | authors can select chapters | SELECT | authenticated | `EXISTS (SELECT 1 FROM stories WHERE stories.id = chapters.story_id AND stories.author_id = auth.uid())` | autor (dup.) |
| 6 | chapters_select | SELECT | public | `EXISTS (SELECT 1 FROM stories s WHERE s.id = chapters.story_id AND s.author_id = auth.uid())` | autor (dup.) |
| 7 | chapters_select_admins | SELECT | public | `EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = ANY (ARRAY['admin','moderator']))` | admin/moderador |
| 8 | chapters_select_author | SELECT | public | `EXISTS (SELECT 1 FROM stories s WHERE s.id = chapters.story_id AND s.author_id = auth.uid())` | autor (dup.) |
| 9 | chapters_select_owner | SELECT | public | ídem 8 | autor (dup.) |
| 10 | chapters_select_published | SELECT | public | `(is_published = true) OR (EXISTS autor) OR (EXISTS admin/moderator)` | unión de 2+1+7 |
| 11 | public_can_see_only_published | SELECT | public | `is_published = true` | dup. de 2 |
| 12 | **public_select_published_chapters** | SELECT | public | `EXISTS (SELECT 1 FROM stories s WHERE s.id = chapters.story_id AND s.status = 'published')` | **todo capítulo de una historia `published`, publicado o no** |
| 13 | authors can delete chapters | DELETE | authenticated | `EXISTS (... stories.author_id = auth.uid())` | autor |
| 14 | chapters_delete_author_or_admin | DELETE | public | autor `OR` admin/moderador (por `profiles.role`) | autor/admin |
| 15 | authors can insert chapters | INSERT | authenticated | WITH CHECK `EXISTS (... stories.author_id = auth.uid())` | autor |
| 16 | chapters_insert_fn_only | INSERT | public | WITH CHECK `false` | sin efecto (nunca permite) |
| 17 | authors can update chapters | UPDATE | authenticated | USING y WITH CHECK `EXISTS (... author_id = auth.uid())` | autor |
| 18 | chapters_update_author_or_admin | UPDATE | public | USING autor `OR` admin/moderador; sin WITH CHECK | autor/admin |

(Filas 1–12: SELECT; 13–14: DELETE; 15–16: INSERT; 17–18: UPDATE. El asesor de rendimiento cita 11 políticas SELECT para `anon` porque no cuenta la #5, restringida a `authenticated`.)

## stories (6; RLS + FORCE)

| Política | Cmd | Roles | USING / WITH CHECK |
|---|---|---|---|
| Author can read own stories | SELECT | public | `auth.uid() = author_id AND deleted_at IS NULL` |
| Owners manage their stories | ALL | public | USING y CHECK `author_id = auth.uid()` |
| Public read published_or_active stories | SELECT | public | `(status = 'published' OR status = 'active') AND deleted_at IS NULL` |
| stories_delete_author_admin | DELETE | public | `author_id = auth.uid() OR EXISTS (profiles p WHERE p.id = auth.uid() AND p.role = 'admin')` |
| stories_select_owner | SELECT | public | `author_id = auth.uid()` |
| stories_update_author_admin | UPDATE | public | USING y CHECK: `author_id = auth.uid() OR EXISTS (admin por profiles.role)` |

No hay política INSERT explícita distinta de `Owners manage their stories` (ALL, CHECK `author_id = auth.uid()`).

## profiles (3)

| Política | Cmd | Roles | USING / WITH CHECK |
|---|---|---|---|
| profiles_insert_own | INSERT | authenticated | CHECK `(SELECT auth.uid()) = id` |
| profiles_select_own | SELECT | authenticated | `(SELECT auth.uid()) = id` |
| **profiles_update_own** | UPDATE | authenticated | USING y CHECK `(SELECT auth.uid()) = id` — **sin restricción de columnas** |

## tags (5)

| Política | Cmd | Roles | USING / WITH CHECK |
|---|---|---|---|
| allow_insert_tags | INSERT | public | CHECK `auth.role() = 'authenticated'` |
| allow_select_tags | SELECT | public | `auth.role() = 'authenticated'` |
| public_read_tags | SELECT | public | `true` |
| tags_admin_write | ALL | authenticated | USING y CHECK `(auth.jwt() ->> 'user_role') = 'admin'` |
| tags_select_public | SELECT | authenticated | `true` |

## story_tags (3)

| Política | Cmd | Roles | USING / WITH CHECK |
|---|---|---|---|
| allow_manage_story_tags | ALL | public | USING y CHECK `auth.uid() = (SELECT stories.author_id FROM stories WHERE stories.id = story_tags.story_id)` |
| story_tags_block_writes | ALL | authenticated | USING `false`, CHECK `false` |
| story_tags_select_authenticated | SELECT | authenticated | `true` |

(Con OR entre permisivas, `story_tags_block_writes` **no bloquea** nada: `allow_manage_story_tags` sigue permitiendo escribir al autor.)

## reading_progress (3; FORCE)
`rp_insert_own` INSERT CHECK `user_id = auth.uid()` · `rp_select_own` SELECT `user_id = auth.uid()` · `rp_update_own` UPDATE USING/CHECK `user_id = auth.uid()`. Sin DELETE.

## reading_lists (4)
select: `is_public OR owner_id = auth.uid()` · insert: CHECK `owner_id = auth.uid()` · update: USING/CHECK `owner_id = auth.uid()` · delete: `owner_id = auth.uid()`.

## reading_list_items (3)
select: lista `is_public` o propietario · insert: CHECK lista del propietario · delete: lista del propietario. Sin UPDATE.

## pending_reads (4)
select/insert/update/delete restringidos a `user_id = auth.uid()`.

## notifications (2)
`Admins can view all notifications` ALL, public, USING `EXISTS (profiles WHERE id = auth.uid() AND role = 'admin')` · `Users can view their own notifications` SELECT, public, `auth.uid() = user_id`. Sin INSERT para usuarios normales.

## chapter_drafts
RLS + FORCE, **sin políticas** (deniega todo salvo roles con BYPASSRLS).

## suggestions, suggestion_applies, writing_progress
**RLS deshabilitado** — sin políticas aplicables.

## Storage
0 políticas (`pg_policies` schema `storage`); 0 buckets.

## Dependencias detectadas entre políticas y objetos
- Políticas de `chapters`, `stories`, `notifications` dependen de `profiles.role` (valores `admin`, `moderator`).
- Políticas de `chapters` y `story_tags` dependen de `stories.author_id`; `public_select_published_chapters` depende de `stories.status`.
- `tags_admin_write` depende del claim JWT `user_role` (no se encontró hook de Auth que lo defina).

create or replace function public.soft_delete_story_and_chapters(p_story_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_author uuid;
  v_is_admin boolean;
  has_chapters boolean;
  has_deleted_at boolean;
  has_status boolean;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select author_id into v_author from public.stories where id = p_story_id;
  if not found then
    raise exception 'story % not found', p_story_id using errcode = 'P0002';
  end if;

  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  ) into v_is_admin;

  if v_author is distinct from auth.uid() and not v_is_admin then
    raise exception 'forbidden: not the author of this story' using errcode = '42501';
  end if;

  has_chapters := to_regclass('public.chapters') is not null;

  if has_chapters then
    select exists(select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'chapters' and column_name = 'deleted_at')
      into has_deleted_at;
    select exists(select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'chapters' and column_name = 'status')
      into has_status;

    if has_deleted_at and has_status then
      execute 'update public.chapters set deleted_at = now(), updated_at = now(), status = ''deleted''
               where story_id = $1 and deleted_at is null' using p_story_id;
    elsif has_deleted_at then
      execute 'update public.chapters set deleted_at = now(), updated_at = now()
               where story_id = $1 and deleted_at is null' using p_story_id;
    elsif has_status then
      execute 'update public.chapters set status = ''deleted'', updated_at = now()
               where story_id = $1' using p_story_id;
    end if;
  end if;

  update public.stories
     set deleted_at = now(), updated_at = now(), status = 'deleted'
   where id = p_story_id;
end;
$$;

revoke execute on function public.soft_delete_story_and_chapters(uuid) from public, anon;
grant  execute on function public.soft_delete_story_and_chapters(uuid) to authenticated;

create or replace function public.create_chapter(
  p_story_id uuid,
  p_title text,
  p_content text,
  p_chapter_number integer default null,
  p_is_published boolean default false
)
returns table(created_id uuid)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  owner_id uuid;
  new_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select author_id into owner_id from public.stories where id = p_story_id;
  if owner_id is null then
    raise exception 'Story % not found', p_story_id;
  end if;

  if owner_id is distinct from auth.uid() then
    raise exception 'Forbidden: you are not the author of the story' using errcode = '42501';
  end if;

  insert into public.chapters (id, story_id, title, content, chapter_number, is_published, created_at, updated_at)
  values (new_id, p_story_id, p_title, p_content, p_chapter_number, p_is_published, now(), now());

  return query select new_id;
end;
$$;

revoke execute on function public.create_chapter(uuid, text, text, integer, boolean) from public, anon;
grant  execute on function public.create_chapter(uuid, text, text, integer, boolean) to authenticated;

revoke execute on function public.handle_auth_user_insert() from public, anon, authenticated;

alter function public.fn_refresh_writing_progress(uuid) security definer;
alter function public.fn_refresh_writing_progress(uuid) set search_path = public, pg_temp;
revoke execute on function public.fn_refresh_writing_progress(uuid) from public, anon;
grant  execute on function public.fn_refresh_writing_progress(uuid) to authenticated;

alter table public.writing_progress enable row level security;
revoke insert, update, delete, truncate on public.writing_progress from anon, authenticated;

create policy writing_progress_select_visible
  on public.writing_progress for select
  using (
    exists (
      select 1 from public.stories s
      where s.id = writing_progress.story_id
        and (
          s.author_id = (select auth.uid())
          or (s.status in ('published', 'active') and s.deleted_at is null)
        )
    )
  );

revoke all on public.chapter_drafts from anon;
create policy chapter_drafts_owner_all
  on public.chapter_drafts for all to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

alter table public.suggestions enable row level security;
revoke all on public.suggestions from anon;
revoke truncate on public.suggestions from authenticated;
create policy suggestions_owner_all
  on public.suggestions for all to authenticated
  using (exists (select 1 from public.chapter_drafts d
                 where d.id = suggestions.draft_id and d.author_id = (select auth.uid())))
  with check (exists (select 1 from public.chapter_drafts d
                      where d.id = suggestions.draft_id and d.author_id = (select auth.uid())));

alter table public.suggestion_applies enable row level security;
revoke all on public.suggestion_applies from anon;
revoke truncate on public.suggestion_applies from authenticated;
create policy suggestion_applies_owner_all
  on public.suggestion_applies for all to authenticated
  using (exists (select 1 from public.suggestions s
                 join public.chapter_drafts d on d.id = s.draft_id
                 where s.id = suggestion_applies.suggestion_id and d.author_id = (select auth.uid())))
  with check (exists (select 1 from public.suggestions s
                      join public.chapter_drafts d on d.id = s.draft_id
                      where s.id = suggestion_applies.suggestion_id and d.author_id = (select auth.uid())));

revoke insert, update on public.profiles from anon, authenticated;
grant insert (id, email, username, display_name, avatar_url, bio) on public.profiles to authenticated;
grant update (username, display_name, avatar_url, bio, updated_at) on public.profiles to authenticated;

drop policy if exists public_select_published_chapters on public.chapters;

create or replace view public.vw_library_books as
 select s.id as story_id,
    s.title,
    s.slug,
    s.description,
    s.cover_url,
    s.status,
    s.created_at,
    s.updated_at,
    p.id as author_id,
    coalesce(p.display_name, p.username, p.id::text) as author_name,
    p.username as author_username,
    p.avatar_url as author_avatar,
    coalesce(allc.total, 0::bigint) as total_chapters,
    coalesce(pubc.published, 0::bigint) as published_chapters,
    coalesce(draftc.drafts, 0::bigint) as draft_chapters,
        case
            when coalesce(allc.total, 0::bigint) = 0 then 0::numeric
            else round(coalesce(pubc.published, 0::bigint)::numeric / allc.total::numeric * 100::numeric, 2)
        end as publication_percentage,
    ((((coalesce(pubc.published, 0::bigint) || ' publicados de '::text) || coalesce(allc.total, 0::bigint)) || ' ('::text) || coalesce(
        case
            when coalesce(allc.total, 0::bigint) = 0 then 0::numeric
            else floor(coalesce(pubc.published, 0::bigint)::numeric / allc.total::numeric * 100::numeric)
        end, 0::numeric)::text) || '%)'::text as publication_summary,
    coalesce(genres.genres_list, ''::text) as genres,
    coalesce(tags.tags_list, ''::text) as tags,
    wp.percentage as writing_percentage,
    wp.updated_at as writing_progress_updated_at,
    lastpub.last_published_at,
    lastpub.last_published_title
   from stories s
     left join profiles p on p.id = s.author_id
     left join ( select chapters.story_id, count(*) as total
                   from chapters group by chapters.story_id) allc on allc.story_id = s.id
     left join ( select chapters.story_id, count(*) as published
                   from chapters where chapters.is_published = true
                  group by chapters.story_id) pubc on pubc.story_id = s.id
     left join ( select chapters.story_id, count(*) as drafts
                   from chapters where chapters.is_published = false
                  group by chapters.story_id) draftc on draftc.story_id = s.id
     left join ( select st.story_id,
                   string_agg(t.name, ', '::text order by t.name) filter (where t.type = 'genre'::text) as genres_list
                   from story_tags st join tags t on t.id = st.tag_id
                  group by st.story_id) genres on genres.story_id = s.id
     left join ( select st.story_id,
                   string_agg(t.name, ', '::text order by t.name) filter (where t.type = 'tag'::text) as tags_list
                   from story_tags st join tags t on t.id = st.tag_id
                  group by st.story_id) tags on tags.story_id = s.id
     left join ( select chapters.story_id,
                   max(chapters.published_at) as last_published_at,
                   (array_agg(chapters.title order by chapters.published_at desc))[1] as last_published_title
                   from chapters where chapters.is_published = true
                  group by chapters.story_id) lastpub on lastpub.story_id = s.id
     left join writing_progress wp on wp.story_id = s.id
  where s.deleted_at is null
    and s.status in ('published', 'active');

revoke insert, update, delete, truncate on public.vw_library_books from anon, authenticated;

alter function public.soft_delete_story(uuid)                      set search_path = public, pg_temp;
alter function public.trg_chapters_after_change()                  set search_path = public, pg_temp;
alter function public.prevent_writing_progress_for_deleted_story() set search_path = public, pg_temp;
alter function public.trg_generate_story_slug()                    set search_path = public, pg_temp;
alter function public.trg_stories_set_slug()                       set search_path = public, pg_temp;
alter function public.fn_generate_slug(text)                       set search_path = public, pg_temp;
revoke execute on function public.soft_delete_story(uuid) from public, anon;
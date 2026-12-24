-- =============================================================================
-- K0-09a — Pruebas de LECTURA del parche de seguridad del 12-dic
-- (matriz T4–T8, T14, T17 de docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md §7)
--
-- ⚠️  EJECUTAR SOLO EN UN ENTORNO AISLADO (Supabase local con Docker o rama de
--     Supabase) con el esquema recreado. NUNCA contra producción.
--
-- Cómo se ejecuta (conectado como `postgres`):
--   psql "$DB_URL_LOCAL" -v ON_ERROR_STOP=1 -f supabase/tests/K0-09a_pruebas_lectura.sql
--
-- Qué hace:
--   1. Abre una transacción y crea datos FALSOS (3 perfiles, 5 historias,
--      6 capítulos) con UUID fijos que empiezan por 0000…
--   2. Se hace pasar por cada persona (anon, usuario A, usuario B, admin)
--      con `SET LOCAL ROLE` + `request.jwt.claims`, como hace PostgREST.
--   3. Guarda cada resultado en una tabla temporal y la muestra al final.
--   4. Hace ROLLBACK: no deja nada guardado.
--
-- Resultado: la columna `ok` debe ser true en todas las filas salvo las
-- marcadas `conocido` (fallos ya documentados que se arreglan en otra tarea).
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 0. Tabla de resultados (temporal, visible para los roles simulados)
-- -----------------------------------------------------------------------------
-- Cada conteo se guarda en una variable de sesión (set_config, válida para
-- cualquier rol) y al final se arma la tabla como postgres.
create temp table k_results (
  test      text,
  persona   text,
  descr     text,
  esperado  bigint,
  obtenido  bigint,
  nota      text default ''
) on commit drop;

-- -----------------------------------------------------------------------------
-- 1. Datos falsos (como postgres, que salta RLS)
--    Perfiles: A = autor, B = otro usuario, ADM = admin de prueba.
--    profiles.id no tiene FK a auth.users, así que no hace falta crear usuarios Auth.
-- -----------------------------------------------------------------------------
insert into public.profiles (id, username, display_name, email, role) values
  ('00000000-0000-4000-a000-00000000000a', 'k09_autor_a', 'Autor A', 'k09a@example.test', 'reader'),
  ('00000000-0000-4000-a000-00000000000b', 'k09_user_b',  'Usuario B', 'k09b@example.test', 'reader'),
  ('00000000-0000-4000-a000-0000000000ad', 'k09_admin',   'Admin', 'k09adm@example.test', 'admin');

-- Historias (todas de A). Se crean en 'draft' y se les pone el estado final
-- DESPUÉS de insertar capítulos, porque el trigger trg_chapters_after_change
-- cambia el estado de la historia al publicar un capítulo.
insert into public.stories (id, author_id, title, status) values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-00000000000a', 'K09 publicada', 'draft'),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-00000000000a', 'K09 borrador',  'draft'),
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-00000000000a', 'K09 borrada',   'draft'),
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-00000000000a', 'K09 active',    'draft');

insert into public.chapters (id, story_id, title, content, chapter_number, is_published) values
  -- historia 1 (published): uno publicado y uno NO publicado
  ('00000000-0000-4000-c000-000000000011', '00000000-0000-4000-b000-000000000001', 'pub',    'x', 1, true),
  ('00000000-0000-4000-c000-000000000012', '00000000-0000-4000-b000-000000000001', 'nopub',  'x', 2, false),
  -- historia 2 (draft): un capítulo no publicado
  ('00000000-0000-4000-c000-000000000021', '00000000-0000-4000-b000-000000000002', 'nopub',  'x', 1, false),
  -- historia 3 (borrada): un capítulo publicado
  ('00000000-0000-4000-c000-000000000031', '00000000-0000-4000-b000-000000000003', 'pub',    'x', 1, true),
  -- historia 4 (active): un capítulo publicado
  ('00000000-0000-4000-c000-000000000041', '00000000-0000-4000-b000-000000000004', 'pub',    'x', 1, true);

update public.stories set status = 'published' where id = '00000000-0000-4000-b000-000000000001';
update public.stories set status = 'draft'     where id = '00000000-0000-4000-b000-000000000002';
update public.stories set status = 'deleted', deleted_at = now()
                                               where id = '00000000-0000-4000-b000-000000000003';
update public.stories set status = 'active'    where id = '00000000-0000-4000-b000-000000000004';

-- -----------------------------------------------------------------------------
-- 2. Persona: ANON (visitante sin sesión)
-- -----------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select set_config('k09.t4', (select count(*) from public.chapters where id = '00000000-0000-4000-c000-000000000012')::text, true);  -- T4
select set_config('k09.t5', (select count(*) from public.chapters where id = '00000000-0000-4000-c000-000000000011')::text, true);  -- T5
select set_config('k09.t5b', (select count(*) from public.chapters where id = '00000000-0000-4000-c000-000000000021')::text, true);  -- T5b
select set_config('k09.t14', (select count(*) from public.vw_library_books where story_id = '00000000-0000-4000-b000-000000000001')::text, true);  -- T14
select set_config('k09.t14b', (select count(*) from public.vw_library_books where story_id = '00000000-0000-4000-b000-000000000002')::text, true);  -- T14b
select set_config('k09.t14c', (select count(*) from public.vw_library_books where story_id = '00000000-0000-4000-b000-000000000003')::text, true);  -- T14c
select set_config('k09.t14d', (select count(*) from public.stories where id = '00000000-0000-4000-b000-000000000002')::text, true);  -- T14d
select set_config('k09.t17', (select count(*) from public.chapters where id = '00000000-0000-4000-c000-000000000031')::text, true);  -- T17
select set_config('k09.n02', (select count(*) from public.stories where id = '00000000-0000-4000-b000-000000000004')::text, true);  -- N02
select set_config('k09.wp', (select count(*) from public.writing_progress where story_id = '00000000-0000-4000-b000-000000000002')::text, true);  -- WP
select set_config('k09.prf', (select count(*) from public.profiles where id = '00000000-0000-4000-a000-00000000000a')::text, true);  -- PRF

reset role;

-- -----------------------------------------------------------------------------
-- 3. Persona: USUARIO B (con sesión, no es el autor)
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-00000000000b","role":"authenticated"}', true);

select set_config('k09.t6', (select count(*) from public.chapters where id = '00000000-0000-4000-c000-000000000012')::text, true);  -- T6
select set_config('k09.t6b', (select count(*) from public.chapters where id = '00000000-0000-4000-c000-000000000021')::text, true);  -- T6b
select set_config('k09.t6c', (select count(*) from public.stories where id = '00000000-0000-4000-b000-000000000002')::text, true);  -- T6c
select set_config('k09.prfb', (select count(*) from public.profiles where id = '00000000-0000-4000-a000-00000000000a')::text, true);  -- PRFb

reset role;

-- -----------------------------------------------------------------------------
-- 4. Persona: USUARIO A (autor)
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-00000000000a","role":"authenticated"}', true);

select set_config('k09.t7', (select count(*) from public.chapters where id in ('00000000-0000-4000-c000-000000000012',
                                                     '00000000-0000-4000-c000-000000000021'))::text, true);  -- T7
select set_config('k09.t7b', (select count(*) from public.stories where id = '00000000-0000-4000-b000-000000000002')::text, true);  -- T7b
select set_config('k09.t7c', (select count(*) from public.profiles where id = '00000000-0000-4000-a000-00000000000a')::text, true);  -- T7c
select set_config('k09.t7d', (select count(*) from public.writing_progress where story_id = '00000000-0000-4000-b000-000000000002')::text, true);  -- T7d

reset role;

-- -----------------------------------------------------------------------------
-- 5. Persona: ADMIN de prueba (lectura; la escritura es K0-09b)
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000ad","role":"authenticated"}', true);

select set_config('k09.t8', (select count(*) from public.chapters where id in ('00000000-0000-4000-c000-000000000012',
                                                     '00000000-0000-4000-c000-000000000021'))::text, true);  -- T8

reset role;

-- -----------------------------------------------------------------------------
-- 6. Resultado
-- -----------------------------------------------------------------------------
insert into k_results (test, persona, descr, esperado, obtenido, nota) values
  ('T4', 'anon', 'capítulo NO publicado de historia published', 0, current_setting('k09.t4')::bigint, ''),
  ('T5', 'anon', 'capítulo publicado de historia published', 1, current_setting('k09.t5')::bigint, ''),
  ('T5b', 'anon', 'capítulo NO publicado de historia draft', 0, current_setting('k09.t5b')::bigint, ''),
  ('T14', 'anon', 'vista biblioteca: historia published aparece', 1, current_setting('k09.t14')::bigint, ''),
  ('T14b', 'anon', 'vista biblioteca: historia draft NO aparece', 0, current_setting('k09.t14b')::bigint, ''),
  ('T14c', 'anon', 'vista biblioteca: historia borrada NO aparece', 0, current_setting('k09.t14c')::bigint, ''),
  ('T14d', 'anon', 'tabla stories: historia draft NO se ve', 0, current_setting('k09.t14d')::bigint, ''),
  ('T17', 'anon', 'capítulo publicado de historia BORRADA NO se ve', 0, current_setting('k09.t17')::bigint, 'conocido: se arregla en K3-03a (M7)'),
  ('N02', 'anon', 'historia active: ¿se ve? (informativo, ver N-02)', 1, current_setting('k09.n02')::bigint, 'informativo: hoy active es público'),
  ('WP', 'anon', 'writing_progress de historia draft NO se ve', 0, current_setting('k09.wp')::bigint, ''),
  ('PRF', 'anon', 'perfiles ajenos NO se ven (email protegido)', 0, current_setting('k09.prf')::bigint, ''),
  ('T6', 'usuario_B', 'capítulo NO publicado de A', 0, current_setting('k09.t6')::bigint, ''),
  ('T6b', 'usuario_B', 'capítulo de historia draft de A', 0, current_setting('k09.t6b')::bigint, ''),
  ('T6c', 'usuario_B', 'historia draft de A', 0, current_setting('k09.t6c')::bigint, ''),
  ('PRFb', 'usuario_B', 'perfil de A (email protegido)', 0, current_setting('k09.prfb')::bigint, ''),
  ('T7', 'usuario_A', 'sus capítulos NO publicados', 2, current_setting('k09.t7')::bigint, ''),
  ('T7b', 'usuario_A', 'su historia draft', 1, current_setting('k09.t7b')::bigint, ''),
  ('T7c', 'usuario_A', 'su propio perfil', 1, current_setting('k09.t7c')::bigint, ''),
  ('T7d', 'usuario_A', 'writing_progress de su historia draft', 1, current_setting('k09.t7d')::bigint, ''),
  ('T8', 'admin', 'capítulos NO publicados de A', 2, current_setting('k09.t8')::bigint, '');

select test, persona, descr, esperado, obtenido,
       (esperado = obtenido) as ok, nota
  from k_results
 order by test;

select count(*) filter (where esperado <> obtenido and nota = '')  as fallos_nuevos,
       count(*) filter (where esperado <> obtenido and nota <> '') as fallos_conocidos,
       count(*)                                                     as total
  from k_results;

rollback;

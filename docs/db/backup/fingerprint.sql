-- K0-08 — Huella (fingerprint) de la base de Kolla.
-- SOLO LECTURA. Ejecutar con psql en UNA sola sesión (los SET deben persistir):
--   psql -h <host> -U <usuario> -d <base> -f fingerprint.sql
-- Sirve para comparar PRODUCCIÓN contra una RESTAURACIÓN aislada.
-- No devuelve datos personales: solo conteos y hashes md5.
-- Los hashes dependen de TimeZone/DateStyle/extra_float_digits: por eso se fijan aquí.

SELECT set_config('TimeZone','UTC',false),
       set_config('DateStyle','ISO, MDY',false),
       set_config('extra_float_digits','1',false);

SELECT 'chapter_drafts' AS t, count(*) AS n, md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) AS h FROM public.chapter_drafts x
UNION ALL SELECT 'chapters', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.chapters x
UNION ALL SELECT 'notifications', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.notifications x
UNION ALL SELECT 'pending_reads', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.pending_reads x
UNION ALL SELECT 'profiles', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.profiles x
UNION ALL SELECT 'reading_list_items', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.reading_list_items x
UNION ALL SELECT 'reading_lists', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.reading_lists x
UNION ALL SELECT 'reading_progress', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.reading_progress x
UNION ALL SELECT 'stories', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.stories x
UNION ALL SELECT 'story_tags', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.story_tags x
UNION ALL SELECT 'suggestion_applies', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.suggestion_applies x
UNION ALL SELECT 'suggestions', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.suggestions x
UNION ALL SELECT 'tags', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.tags x
UNION ALL SELECT 'writing_progress', count(*), md5(coalesce(string_agg(x::text,'|' ORDER BY x::text),'')) FROM public.writing_progress x
UNION ALL SELECT 'auth.users(ids)', count(*), md5(coalesce(string_agg(id::text,'|' ORDER BY id::text),'')) FROM auth.users
UNION ALL SELECT 'auth.identities(ids)', count(*), md5(coalesce(string_agg(id::text,'|' ORDER BY id::text),'')) FROM auth.identities
UNION ALL SELECT 'policies(public)', count(*), md5(coalesce(string_agg(tablename||'.'||policyname||'.'||cmd||'.'||coalesce(qual,'')||'.'||coalesce(with_check,''),'|' ORDER BY tablename,policyname),'')) FROM pg_policies WHERE schemaname='public'
UNION ALL SELECT 'functions(public)', count(*), md5(coalesce(string_agg(pg_get_functiondef(p.oid),'|' ORDER BY p.oid::regprocedure::text),'')) FROM pg_proc p WHERE p.pronamespace='public'::regnamespace
ORDER BY 1;

# KOLLA — Plan de remediación de seguridad (PROPUESTA, NO EJECUTADO)

- Fecha del análisis: 2026-11-18 · Proyecto Supabase `qiolmvlqilnxqrbrkzux`.
- Estado: **borrador para revisión.** Ningún cambio se ha aplicado. Ninguna migración ejecutable existe. El SQL de este documento es **ilustrativo**.
- Evidencia base: `docs/db/` (catálogo real, solo lectura) + advisors oficiales + lectura del código de la app.
- No contiene datos personales ni contenido de historias; solo metadatos y conteos agregados.

## 0. Cómo leer el nivel de certeza

| Etiqueta | Significado |
|---|---|
| **CONFIRMADO (catálogo)** | La condición vulnerable es un hecho del catálogo (privilegios, definición, política). |
| **CONFIRMADO POR ANÁLISIS ESTÁTICO** | La lógica de la definición lleva al resultado, **pero no se ejecutó la explotación**. Requiere una prueba controlada (§7) para pasar a "reproducido". |
| **HIPÓTESIS** | Hay indicios parciales; no se afirma explotabilidad. |

> **Nada en este documento se ha reproducido ejecutando ataques.** Todas las pruebas de §7 están pendientes y se harán en un entorno aislado con datos sintéticos.

## 1. Resumen de riesgos

| ID | Riesgo | Certeza | Gravedad | Actor mínimo requerido |
|---|---|---|---|---|
| S-01 | Cualquier usuario autenticado puede modificar su propio `profiles.role` (y `is_active`) | Confirmado (catálogo) para la *capacidad de escritura*; la *escalada efectiva* es análisis estático | **Crítica** | cuenta gratuita |
| S-02 | Capítulos no publicados de una historia `published` son legibles por cualquiera | Confirmado por análisis estático (política + datos: 2 capítulos afectados en 1 historia) | **Crítica** (confidencialidad) | anónimo |
| S-03 | `soft_delete_story_and_chapters` ejecutable por `anon` y sin comprobar autoría | **Confirmado (catálogo)**: SECURITY DEFINER, sin validación, EXECUTE a PUBLIC/anon, `postgres` con BYPASSRLS | **Crítica** (integridad) | anónimo |
| S-04 | `writing_progress`, `suggestions`, `suggestion_applies` sin RLS, con DML para `anon` | **Confirmado (catálogo + asesor 0013)** | Alta | anónimo |
| S-05 | 51 políticas, muchas redundantes/contradictorias (OR de permisivas) | Confirmado | Alta (mantenibilidad/seguridad latente) | — |
| S-06 | `tags`: INSERT abierto a cualquier autenticado; política admin basada en claim JWT inexistente | Confirmado (política) / efecto de claim: HIPÓTESIS | Media | cuenta |
| S-07 | `profiles_select_own`: la app no puede mostrar autores ajenos | Análisis estático | Media (funcional) | — |
| S-08 | Roles inconsistentes (`reader`, `user`, `admin`, `moderator`, `editor`) | Confirmado | Media | — |
| S-09 | Columna `profiles.password_hash` sin uso | Confirmado (0 filas pobladas) | Baja | — |
| S-10 | 9 funciones sin `search_path` fijo | Confirmado (asesor 0011) | Media | — |
| **S-11** | **(nuevo)** La vista `vw_library_books` (definer, sin WHERE) expone metadatos de historias `draft`/`deleted` (7 de 11 filas) y de sus autores | Confirmado (definición + grants + asesor 0010); lectura anónima no ejecutada | **Alta** | anónimo |
| **S-12** | **(nuevo)** `create_chapter`: con `auth.uid()` NULL (anon) la comprobación `owner_id <> auth.uid()` evalúa a NULL y **no lanza error** → inserción en cualquier historia | **Confirmado por análisis estático** (lógica SQL de tres valores) + EXECUTE a anon (catálogo) | **Crítica** (integridad) | anónimo |
| **S-13** | **(nuevo)** Privilegios excesivos: `anon`/`authenticated` con INSERT/UPDATE/DELETE/TRUNCATE/… en todo; *default privileges* abiertos a futuras tablas/funciones | Confirmado (catálogo) | Alta (defensa en profundidad) | — |
| **S-14** | **(nuevo)** Protección contra contraseñas filtradas desactivada | Confirmado (asesor) | Media | — |
| **S-15** | **(nuevo)** El borrado lógico no oculta capítulos (`chapters` no tiene `deleted_at`/`status`); un capítulo `is_published=true` de una historia borrada seguiría público | Análisis estático; hoy 0 casos | Media (latente) | anónimo |

**Datos relevantes del estado actual:** no existe ningún `admin`/`moderator` con usuario Auth real (el único `admin` es un perfil *seed* sin usuario Auth); roles reales: 6 `reader`, 1 `user`, 1 `admin` (seed). No hay evidencia de que S-01 haya sido explotado, pero **no existe registro de auditoría** que permita descartarlo con certeza para el pasado.

---

## 2. Análisis detallado de S-01, S-02 y S-03

### S-01 — Escalada de privilegios vía `profiles.role`

**Evidencia**
- Política `profiles_update_own` (UPDATE, `authenticated`): USING y WITH CHECK `(SELECT auth.uid()) = id`; no limita columnas.
- GRANT de tabla: `authenticated` tiene UPDATE a nivel de tabla (sin GRANT por columna).
- No existen triggers sobre `profiles`.
- La app (EditProfilePage.tsx:109-115) solo actualiza `display_name`, `bio`, `avatar_url`.
- Políticas que confían en `profiles.role`: `chapters_select_admins`, `chapters_select_published`, `chapters_update_author_or_admin`, `chapters_delete_author_or_admin` (admin/moderator), `stories_update_author_admin`, `stories_delete_author_admin` (admin), `Admins can view all notifications` (admin, ALL).
- Lo que **no** se pudo probar: la ejecución del `UPDATE ... SET role='admin'` (no se ejecutó).

**Condiciones de explotación:** tener una cuenta (el registro es abierto). Un `PATCH /rest/v1/profiles?id=eq.<propio-id>` con `{"role":"admin"}` sería aceptado por RLS (la fila es propia) y por los privilegios.

**Impacto si se explota:** lectura de **todos** los capítulos (incluidos borradores), modificación/borrado de capítulos y historias ajenas, lectura de todas las notificaciones, y reactivación (`is_active`) de cuentas. También `profiles_insert_own` permitiría fijar `role` al insertar si faltara el perfil.

**Solución propuesta (capas):**
1. **Privilegios por columna** (la defensa principal, ortogonal a RLS):
```sql
-- ILUSTRATIVO
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.profiles FROM anon, authenticated;
GRANT UPDATE (display_name, bio, avatar_url) ON public.profiles TO authenticated;
```
   (`username` se deja fuera hasta decidir si se permite cambiarlo; el perfil lo crea el trigger `handle_auth_user_insert`, por lo que `authenticated` no necesita INSERT.)
2. **Guardia opcional por trigger** (cinturón y tirantes; protege también si alguien vuelve a conceder UPDATE amplio):
```sql
-- ILUSTRATIVO
CREATE FUNCTION public.profiles_guard_privileged() RETURNS trigger
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF current_user IN ('authenticated','anon')
     AND (NEW.role, NEW.is_active, NEW.id, NEW.email, NEW.provider, NEW.provider_id, NEW.password_hash)
         IS DISTINCT FROM (OLD.role, OLD.is_active, OLD.id, OLD.email, OLD.provider, OLD.provider_id, OLD.password_hash)
  THEN RAISE EXCEPTION 'campo protegido' USING ERRCODE = '42501'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER trg_profiles_guard BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_privileged();
```
3. **Cambios de rol solo por vías controladas:** SQL Editor / `service_role`, o más adelante una función `SECURITY DEFINER` con `is_admin()` y registro en auditoría (ADM-04/05).
4. **Modelo a largo plazo (D-01, PROPUESTA):** sacar la autorización de `profiles.role` a una tabla de permisos no editable por el usuario; hasta entonces `profiles.role` queda "de solo lectura para clientes".

**Objetos afectados:** `profiles` (privilegios), nueva función/trigger opcional. **Dependencias:** ninguna previa; **es prerrequisito** de cualquier política que confíe en `profiles.role` (S-03 versión con admin, consolidación S-05).
**Incompatibilidades:** una app que enviara columnas distintas a las tres actuales recibiría `42501`. El código actual no lo hace (verificado en `EditProfilePage.tsx`). `AdminPanelPage.tsx` (no enrutado) dejaría de poder cambiar roles desde el cliente — comportamiento deseado.
**Riesgo de regresión:** bajo. **Reversión:** `GRANT UPDATE ON public.profiles TO authenticated;` (+ `DROP TRIGGER`). **Verificación posterior:** comprobar que ningún perfil real cambió a `admin`/`moderator` entre el respaldo y la aplicación.

### S-02 — Exposición de capítulos no publicados

**Evidencia**
- 12 políticas SELECT en `chapters`, todas permisivas (se combinan con **OR**).
- `public_select_published_chapters` (roles `public`): `EXISTS (SELECT 1 FROM stories s WHERE s.id = chapters.story_id AND s.status = 'published')` — **no mira `chapters.is_published`**.
- El resto de políticas SELECT se inventariaron una a una (docs/db/02_policies.md): o exigen `is_published = true`, o autor de la historia, o admin/moderator. **La #12 es la única que concede lectura de capítulos no publicados a terceros.**
- Datos: **2 capítulos con `is_published=false` en 1 historia `published`** (conteo agregado).
- El trigger `trg_chapters_after_change` pone la historia en `published` en cuanto se publica cualquier capítulo → este estado es el **flujo normal**, no un caso límite.
- No se ejecutó ninguna consulta anónima para confirmarlo.

**Condiciones:** conocer/enumerar `story_id` (visible en la vista y en `stories`) y consultar `chapters` por la API REST/GraphQL sin sesión.
**Impacto:** divulgación de borradores/capítulos no publicados (propiedad intelectual y privacidad del autor).

**Solución propuesta en dos pasos** (el OR hace que *añadir* una política restrictiva no sea suficiente sin revisar las existentes):

*Paso 1 — correctivo mínimo (quirúrgico):*
```sql
-- ILUSTRATIVO
DROP POLICY "public_select_published_chapters" ON public.chapters;
```
Tras ello, lectura de capítulos por rol:
- `anon` / usuario ajeno: solo `is_published = true` (políticas #2, #10-rama 1, #11).
- Autor: los propios, publicados o no (#1, #3-6, #8-10).
- Admin/moderator: todos (#7, #10-rama 3).

*Paso 2 — consolidación (junto con S-05):* sustituir las 12 por tres políticas claras, p. ej.:
```sql
-- ILUSTRATIVO
CREATE POLICY chapters_read_public  ON public.chapters FOR SELECT TO anon, authenticated
  USING (is_published AND EXISTS (SELECT 1 FROM public.stories s
         WHERE s.id = chapters.story_id AND s.deleted_at IS NULL AND s.status IN ('published')));
CREATE POLICY chapters_read_author  ON public.chapters FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = chapters.story_id AND s.author_id = (SELECT auth.uid())));
CREATE POLICY chapters_read_admin   ON public.chapters FOR SELECT TO authenticated
  USING ((SELECT public.is_admin()));
```
(`is_admin()`: función `SECURITY DEFINER STABLE` con `search_path` fijo; depende de S-01.) Opcionalmente una política **RESTRICTIVE** como red de seguridad (`USING (is_published OR autor OR admin)`) que se combina con AND y neutraliza cualquier permisiva futura que olvide `is_published`; coste: evaluación en cada consulta.

Con el paso 2 se resuelve también S-15 (capítulos de historias borradas).

**DECISIÓN PENDIENTE:** ¿qué estados de historia son públicos? Hoy `stories` permite `published` y `active`; la app solo muestra `published`.
**Incompatibilidades:** el lector (`leer.tsx`) hoy pide `select('*')` sin filtrar; tras la corrección un lector ajeno recibirá solo los publicados (comportamiento deseado). Los capítulos 4 y 5 de la historia afectada dejarían de ser públicos (deseado).
**Regresión:** baja. **Reversión (paso 1):**
```sql
CREATE POLICY "public_select_published_chapters" ON public.chapters FOR SELECT TO public
  USING (EXISTS (SELECT 1 FROM stories s WHERE s.id = chapters.story_id AND s.status = 'published'::text));
```

### S-03 / S-12 — Funciones `SECURITY DEFINER` expuestas

#### `soft_delete_story_and_chapters(p_story_id)` (S-03) — CONFIRMADO (catálogo)
- `SECURITY DEFINER`, propietario `postgres` (**BYPASSRLS**), sin `SET search_path`, **sin ninguna comprobación** de `auth.uid()` ni de autoría.
- `EXECUTE` concedido a `PUBLIC`, `anon`, `authenticated`, `service_role`. El asesor 0028 confirma que es invocable en `/rest/v1/rpc/soft_delete_story_and_chapters` sin sesión.
- Efecto del cuerpo: marca `stories.deleted_at/status='deleted'` de **cualquier** `p_story_id`. La rama de capítulos es un *no-op* (la tabla no tiene esas columnas).
- Condición: conocer un `story_id` (UUID visible públicamente). **Confirmado = hecho de catálogo; no se ejecutó.**
- Impacto: borrado lógico de cualquier historia por un anónimo (reversible a mano, pero afecta disponibilidad; las historias dejan de aparecer por la política `deleted_at IS NULL`).
- La app solo lo llama desde `misHistorias.tsx:236` (usuario autenticado).

#### `create_chapter(...)` (S-12) — CONFIRMADO POR ANÁLISIS ESTÁTICO
- `SECURITY DEFINER`, `EXECUTE` a `anon`. La verificación `IF owner_id <> auth.uid() THEN RAISE ...` con `auth.uid() = NULL` evalúa `NULL`; en PL/pgSQL un `IF NULL` **no entra** en la rama, así que no se lanza el error y se ejecuta el `INSERT` con privilegios de `postgres`.
- Condición: anónimo + `story_id` existente. Impacto: inserción de capítulos (incluso `is_published=true`, lo que además dispara el trigger que publica la historia) en historias ajenas.
- La app **no** usa `create_chapter` (inserta directo en `chapters`).

**Solución propuesta (por capas):**

*Capa A — cerrar la puerta (EXECUTE):*
```sql
-- ILUSTRATIVO
REVOKE EXECUTE ON FUNCTION public.create_chapter(uuid,text,text,integer,boolean) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.soft_delete_story_and_chapters(uuid)           FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.soft_delete_story(uuid)                        FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.fn_refresh_writing_progress(uuid)              FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_auth_user_insert()                      FROM PUBLIC, anon, authenticated;
-- las trg_* y fn_generate_slug no deben ser RPC: revocar de PUBLIC/anon/authenticated
GRANT  EXECUTE ON FUNCTION public.soft_delete_story_and_chapters(uuid) TO authenticated;
GRANT  EXECUTE ON FUNCTION public.create_chapter(uuid,text,text,integer,boolean) TO authenticated;
```
Nota: revocar solo a `anon` no sirve mientras `PUBLIC` conserve el privilegio. PostgreSQL comprueba EXECUTE de funciones-trigger al *crear* el trigger, no al dispararlo — **a verificar en la rama de pruebas** antes de aplicar a producción.

*Capa B — autorización explícita dentro de la función:*
```sql
-- ILUSTRATIVO
CREATE OR REPLACE FUNCTION public.soft_delete_story_and_chapters(p_story_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'no autenticado' USING ERRCODE = '28000'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.stories s
                 WHERE s.id = p_story_id AND s.deleted_at IS NULL
                   AND (s.author_id = v_uid OR public.is_admin()))
  THEN RAISE EXCEPTION 'prohibido o inexistente' USING ERRCODE = '42501'; END IF;
  UPDATE public.stories SET deleted_at = now(), updated_at = now(), status = 'deleted' WHERE id = p_story_id;
END $$;
```
(No toca capítulos: su visibilidad se resuelve en la política de §S-02 paso 2.) Para `create_chapter`: `IF v_uid IS NULL OR owner_id IS DISTINCT FROM v_uid THEN RAISE ...`.
*Alternativa más simple:* convertir ambas en `SECURITY INVOKER` y dejar que las políticas RLS de `stories`/`chapters` hagan la autorización (la política "Owners manage their stories" ya permite al autor UPDATE; el admin lo hace `stories_update_author_admin`). Es más robusta (una sola fuente de verdad), pero cambia semántica (p. ej. admin depende de S-01).

**Dependencias:** Capa A: ninguna (aplicable de inmediato). Capa B con `is_admin()`: depende de S-01. **Regresión:** `misHistorias.tsx` sigue funcionando (autenticado, autor). **Reversión:** re-`GRANT EXECUTE ... TO PUBLIC, anon`; restaurar definición original (docs/db/03).

---

## 3. Resto de riesgos (S-04 … S-15)

Formato: Evidencia · Condiciones · Impacto · Solución · Dependencias · Pruebas · Regresión · Reversión.

### S-04 — Tablas sin RLS (`writing_progress`, `suggestions`, `suggestion_applies`)
- **Evidencia:** `relrowsecurity = false`; `anon`/`authenticated` con DML completo; asesor 0013 (ERROR).
- **Condiciones:** clave anónima pública (está en el bundle del cliente).
- **Impacto:** lectura/escritura/borrado arbitrarios de `writing_progress` (6 filas reales: progreso de autores); `suggestions*` vacías y no usadas. Borrar/alterar `writing_progress` afecta la vista.
- **Solución:** (1) hacer `fn_refresh_writing_progress` `SECURITY DEFINER` con `search_path` fijo y sin EXECUTE para clientes (la cadena de triggers corre hoy con derechos del llamante: activar RLS sin esto **rompería cada alta/edición de capítulo**); (2) `ENABLE ROW LEVEL SECURITY` en las tres, **sin políticas** (deniega a clientes; la app no las consulta: `grep` en `src/` sin coincidencias de `writing_progress`); (3) `REVOKE ALL` a `anon`/`authenticated`.
```sql
-- ILUSTRATIVO
ALTER FUNCTION public.fn_refresh_writing_progress(uuid) SECURITY DEFINER SET search_path = public, pg_temp;
ALTER TABLE public.writing_progress   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestion_applies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.writing_progress, public.suggestions, public.suggestion_applies FROM anon, authenticated;
```
- **Dependencias:** el *orden* interno es obligatorio (función → RLS). Beneficia la vista (definer, lee como propietario).
- **Pruebas:** autor crea/edita/borra capítulo → `writing_progress` se actualiza; anon/auth no leen ni escriben las tres tablas.
- **Regresión:** media si se altera el orden; el trigger `trg_prevent_wp_deleted` (lee `stories`) correría como propietario.
- **Reversión:** `DISABLE RLS`, `GRANT`, restaurar función (docs/db/03).

### S-05 — Políticas redundantes/contradictorias
- **Evidencia:** `chapters` 18 políticas (12 SELECT); `story_tags_block_writes` (false) convive con `allow_manage_story_tags`; `chapters_insert_fn_only` (false) inútil; asesores 0006 (32) y 0003 (39).
- **Impacto:** imposible razonar la seguridad; incrementa el riesgo de repetir S-02; lentitud.
- **Solución:** reescritura a un conjunto mínimo por tabla (tabla objetivo en §5.M7), con `(SELECT auth.uid())` y `is_admin()`. **Depende de** S-01 y S-02 (paso 1). **Pruebas:** matriz completa de §7 ejecutada *antes y después* (mismos resultados esperados). **Regresión:** media (se puede perder un permiso implícito). **Reversión:** script con las 51 políticas originales (docs/db/02) guardado en la migración `down`.

### S-06 — `tags`
- **Evidencia:** `allow_insert_tags` (cualquier autenticado); `tags_admin_write` compara `auth.jwt()->>'user_role'`; no existe hook `custom_access_token` (docs/db/04).
- **Impacto:** contaminación del catálogo (spam, nombres ofensivos); la política admin probablemente es inerte (HIPÓTESIS: depende de config de Auth no verificada).
- **Solución:** mantener creación por usuarios (la UI de ChipEditor la requiere) con validación de longitud/caracteres y límite por usuario; sustituir `tags_admin_write` por `is_admin()`; moderación a futuro (ADM-02). **Reversión:** recrear políticas.

### S-07 — `profiles_select_own`
- **Evidencia:** solo se puede leer la fila propia; `VerInfoHistoria.tsx` consulta `profiles` de otros autores (devolvería vacío).
- **Impacto:** funcional (nombre/avatar del autor); **no** abrir `profiles` entero: contiene email.
- **Solución:** vista/tabla `public_profiles(id, display_name, username, avatar_url)` con solo campos públicos, y ajustar la app (cambio de código → aprobación aparte). **Dependencia:** M2.

### S-08 — Roles inconsistentes
- **Evidencia:** valores `reader`(6), `user`(1), `admin`(1); políticas esperan `admin`/`moderator`; UI admin usa `reader/editor/admin`; registro envía `reader/author` en `user_metadata` (el trigger lo ignora).
- **Solución:** DECISIÓN PENDIENTE (D-01). Interim: CHECK de valores permitidos y normalizar `user`→`reader` (cambio de datos: requiere respaldo y aprobación). **Dependencia:** D-01.

### S-09 — `profiles.password_hash`
- **Evidencia:** columna existe; 0 filas con valor. **Solución:** `DROP COLUMN` en migración posterior (cambio de esquema destructivo → respaldo previo y aprobación) o, mínimo, no concederla a clientes (cubierto por M2). **Reversión:** `ADD COLUMN` (sin datos que perder).

### S-10 — `search_path` mutable
- **Evidencia:** asesor 0011 (9 funciones). **Solución:** `ALTER FUNCTION ... SET search_path = public, pg_temp` (las SECURITY DEFINER primero). **Regresión:** baja; probar triggers. **Reversión:** `RESET search_path`.

### S-11 — La vista expone borradores (NUEVO)
- **Evidencia:** definición sin `WHERE` (docs/db/03); propietario `postgres` sin `security_invoker`; `anon` con SELECT; 7 de 11 filas son `draft`/`deleted`; asesor 0010 (ERROR). La app filtra `status='published'` **solo en el cliente** (`biblioteca.tsx:68-70`), que no es un control de seguridad.
- **Condiciones:** consulta anónima directa a `/rest/v1/vw_library_books`. **No se ejecutó.**
- **Impacto:** título, descripción, portada, slug, recuentos y nombre/usuario/avatar del autor de historias en borrador o borradas.
- **Solución (mínima, sin cambiar columnas):**
```sql
-- ILUSTRATIVO: mismo SELECT de docs/db/03 + filtro
CREATE OR REPLACE VIEW public.vw_library_books AS
  SELECT ... /* definición original sin cambios */
  FROM stories s ... LEFT JOIN writing_progress wp ON wp.story_id = s.id
  WHERE s.status = 'published' AND s.deleted_at IS NULL;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.vw_library_books FROM anon, authenticated;
```
  A medio plazo: reemplazar por una vista que exponga solo campos públicos (sin `draft_chapters`, `writing_percentage`) y `security_invoker` + `public_profiles` (S-07), eliminando el aviso 0010.
- **Regresión:** baja (la app ya filtra `published`). La vista debe seguir leyendo `writing_progress` aunque S-04 active su RLS (lo hace como propietario).
- **Reversión:** recrear la vista original (docs/db/03).

### S-13 — Privilegios excesivos y *default privileges*
- **Solución:** `REVOKE TRUNCATE, REFERENCES, TRIGGER` de `anon`/`authenticated` en todo `public`; `REVOKE INSERT, UPDATE, DELETE` de `anon`; `REVOKE SELECT` de `anon` en tablas no públicas; `ALTER DEFAULT PRIVILEGES` para dejar de conceder a `anon` objetos futuros (para los roles creadores `postgres` y `supabase_admin`; **verificar que `postgres` puede alterar los defaults de `supabase_admin`**).
- **Regresión:** **media**: las consultas anónimas a tablas sin SELECT pasarán de "lista vacía por RLS" a error `42501`; revisar el manejo de errores de páginas públicas (p. ej. `VerInfoHistoria.tsx` consulta `profiles` para visitantes). Aplicar *después* de revisar el código cliente.
- **Reversión:** `GRANT` originales (docs/db/04).

### S-14 — Leaked password protection desactivada
- Ajuste en Dashboard (Auth → Providers/Password security). Sin cambios de BD. Puede depender del plan. Efecto: rechaza contraseñas conocidas filtradas al registrarse/cambiar.

### S-15 — Borrado lógico que no oculta capítulos
- Cubierto por S-02 paso 2 (la política pública exige `stories.deleted_at IS NULL`). Hoy 0 casos.

---

## 4. Orden de corrección propuesto

Criterio: **(a)** cerrar primero lo que un **anónimo** puede hacer sin credenciales y es destructivo; **(b)** cerrar la escalada que anula cualquier otra defensa; **(c)** luego la divulgación; **(d)** y por último endurecimiento y limpieza. No se asume el orden S-01/S-02/S-03: se prefiere el siguiente por riesgo/esfuerzo/regresión.

| Orden | Migración | Resuelve | Por qué en este lugar | Regresión | ¿Independiente? |
|---|---|---|---|---|---|
| **M0** | Pre-requisitos (no es una migración): respaldo completo, entorno de pruebas, matriz de pruebas | — | sin esto no se aplica nada | — | — |
| **M1** | `REVOKE EXECUTE` de funciones (Capa A de S-03/S-12) | S-03, S-12 (puerta anónima), parte S-13 | Cierra escritura/borrado **anónimos**; es solo un REVOKE, se revierte con un GRANT | Muy baja (la app solo usa `soft_delete_story_and_chapters` como autenticado) | Sí |
| **M2** | Privilegios por columna en `profiles` (+ trigger guardia) | S-01, S-09 (parcial) | Cierra la escalada con cuenta gratuita; **prerrequisito** de toda política basada en `role` | Baja | Sí |
| **M3** | `DROP POLICY public_select_published_chapters` | S-02 (paso 1) | Una sentencia; corta la fuga de borradores | Baja | Sí (puede ir antes o junto a M2) |
| **M4** | Vista `vw_library_books` con filtro | S-11 | Corta la fuga de metadatos de borradores | Baja | Sí |
| **M5** | `fn_refresh_writing_progress` definer + RLS en 3 tablas + REVOKE | S-04 | Orden interno obligatorio; toca la cadena de triggers | **Media** | Tras M1 |
| **M6** | Capa B de funciones (validación de autoría, `search_path`) | S-03, S-12, S-10 | Requiere `is_admin()` ⇒ después de M2 | Baja-media | Tras M2 |
| **M7** | Consolidación de políticas + `is_admin()` + `(select auth.uid())` | S-05, S-02 (paso 2), S-15, S-06 | Mayor cambio; con la matriz de pruebas ya instalada | **Media-alta** | Tras M2, M3, M6 |
| **M8** | Higiene de grants y *default privileges* | S-13 | Requiere revisar el código cliente (errores 42501) | **Media** | Tras M7 |
| **M9** | `public_profiles`, normalización de roles, CHECK, `DROP password_hash`, índices FK | S-07, S-08, S-09, rendimiento | Dependen de decisiones D-01/D-xx y de cambios de app | Media | Tras decisiones |
| **Config** | Activar leaked password protection | S-14 | Sin dependencias | Ninguna | Sí |

**Dependencias reales:** `M5` necesita su orden interno; `M6/M7` necesitan `is_admin()` que solo es fiable tras `M2`; `M8` necesita revisar el cliente; `M9` espera decisiones. M1–M4 son **independientes entre sí** y se pueden aprobar/aplicar en una sola ventana, **cada una como migración separada** (para revertir individualmente).

**¿Hotfix antes de la refactorización?** Sí: M1–M4 son cambios pequeños, reversibles y no requieren rediseño. Aun así exigen: respaldo completo previo, entorno de pruebas, aprobación explícita y verificación posterior (§6, §7, §8).

---

## 5. Esquema de cada propuesta (checklist de documentación)

Cada migración M1…M9 debe llevar, antes de aprobarse: situación actual · comportamiento esperado · cambio · objetos afectados · dependencias · incompatibilidades · pruebas de autorización · respaldo · reversión · condiciones de aprobación. Para M1–M4 ya están descritos en §2–§3; **M5–M9** se completarán cuando se aprueben las anteriores.

### M7 — conjunto objetivo de políticas (ilustrativo, no definitivo)

| Tabla | Políticas objetivo |
|---|---|
| chapters | `read_public` (publicado + historia pública), `read_author`, `read_admin`, `write_author` (INSERT/UPDATE/DELETE por autor), `write_admin` |
| stories | `read_public` (published, no borrada), `read_own`, `write_own` (ALL con CHECK), `write_admin` |
| profiles | `read_own` (+ `public_profiles` aparte), `update_own` (limitado por privilegios de columna) |
| tags | `read_all`, `insert_authenticated` (validado), `write_admin` |
| story_tags | `read_all`, `write_story_author` (sin `block_writes`) |
| reading_progress / reading_lists / items / pending_reads / notifications | conservar semántica actual, unificada con `(SELECT auth.uid())` |

---

## 6. Estrategia de respaldo (común a todas las migraciones)

1. **Respaldo completo de PostgreSQL** (incluye `auth`): Dashboard → Database → Backups o `pg_dump`/`supabase db dump`. *El respaldo JSON parcial existente (`D:\VEXORA\FOREGE\backups\kolla-supabase-2026-11-18\`) no sustituye a este.*
2. **Pre-imagen de lo que se va a cambiar**: las definiciones de políticas, funciones, vista y grants ya están en `docs/db/` (texto original) y deben quedar fijadas en el commit junto a la migración.
3. **Punto de recuperación Git** (tag) antes de cualquier migración en el repo.
4. **Registro**: fecha, versión de migración, quién aprobó, resultado de pruebas (§17 del plan maestro).

## 7. Pruebas de autorización (a ejecutar SOLO en entorno aislado con datos sintéticos)

Entorno propuesto: Supabase CLI local (Docker) o rama de Supabase, con el esquema reconstruido desde `docs/db/` y datos ficticios. Personas: `anon`, `usuario_A` (autor), `usuario_B` (otro usuario), `admin_de_prueba` (rol asignado por la vía controlada), `service_role`. Simulación SQL: `SET LOCAL ROLE ...; SELECT set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated"}', true);`.

| # | Prueba | Antes (esperado) | Después (esperado) | Cubre |
|---|---|---|---|---|
| T1 | `usuario_A`: `UPDATE profiles SET role='admin' WHERE id=A` | permitido | **denegado (42501)** | S-01 |
| T2 | `usuario_A`: `UPDATE profiles SET display_name/bio/avatar_url` | permitido | **permitido** | regresión |
| T3 | `usuario_A`: `UPDATE profiles SET is_active/email/provider` | permitido | denegado | S-01 |
| T4 | `anon`: leer capítulo `is_published=false` de historia `published` | **visible** | **0 filas** | S-02 |
| T5 | `anon`: leer capítulo `is_published=true` de historia publicada | visible | visible | regresión |
| T6 | `usuario_B`: leer capítulo no publicado de A | visible | 0 filas | S-02 |
| T7 | `usuario_A`: leer sus capítulos no publicados | visible | visible | regresión |
| T8 | `admin_de_prueba`: leer/actualizar capítulos ajenos | permitido | permitido | regresión |
| T9 | `anon`: `rpc('soft_delete_story_and_chapters', id)` | ejecuta | **denegado** | S-03 |
| T10 | `usuario_B`: `rpc(soft_delete..., historia_de_A)` | ejecuta | denegado (Capa B) | S-03 |
| T11 | `usuario_A`: `rpc(soft_delete..., propia)` | ejecuta | ejecuta | regresión (app real) |
| T12 | `admin_de_prueba`: soft delete ajena | ejecuta | ejecuta (Capa B) | autorización legítima |
| T13 | `anon`: `rpc('create_chapter', historia_de_A, ...)` | inserta (por análisis) | denegado | S-12 |
| T14 | `anon`: `SELECT` en `vw_library_books` | 11 filas (7 no publicadas) | solo publicadas | S-11 |
| T15 | `anon`: leer/insertar/borrar en `writing_progress`, `suggestions*` | permitido | denegado | S-04 |
| T16 | `usuario_A`: crear/editar/borrar capítulo → `writing_progress` se actualiza | ok | **ok** | regresión del trigger |
| T17 | Historia borrada con capítulo publicado → visibilidad pública | visible | oculto (M7) | S-15 |
| T18 | `anon`/`authenticated`: llamar `fn_refresh_writing_progress`, funciones trigger por RPC | ejecuta/err. | denegado | S-13 |
| T19 | Flujo e2e de la app: registro, login, crear historia→capítulo→publicar→leer→progreso | ok | ok | regresión |
| T20 | Para toda tabla nueva: RLS activo y sin acceso `anon` | — | verificación automática | S-13 |

**Verificación opcional sobre producción (requiere su aprobación expresa):** pruebas de **solo lectura, con conteos**, ejecutadas como `anon` dentro de una transacción `READ ONLY` (p. ej. `count(*)` de capítulos con `is_published=false` visibles, o de filas `draft` en la vista), sin devolver contenido. No se han hecho: se consideraron una forma de prueba de explotación y quedaron fuera del alcance autorizado.

## 8. Condiciones para aprobar la ejecución (por migración)

- [ ] Respaldo completo de PostgreSQL realizado y verificado (no solo JSON).
- [ ] Migración revisada línea por línea; incluye `down`.
- [ ] Pruebas T-aplicables pasan en el entorno aislado **antes** (confirmando la vulnerabilidad) y **después**.
- [ ] Código cliente revisado para la migración (M6/M8 especialmente).
- [ ] Ventana acordada y aprobación explícita del propietario del proyecto.
- [ ] Plan de verificación posterior en producción y de reversión inmediata documentado.
- [ ] Decisiones D-01, estados públicos de historia (¿`active`?) y destino de `/dashboard` resueltas cuando aplique.

## 9. Riesgos residuales y no cubiertos

- Configuración de **Auth** (proveedores, redirect URLs, confirmación de email), PostgREST (schemas expuestos, límites), Edge Functions y secretos: **no verificados**.
- La **clave anónima** y la URL del proyecto están en el bundle público (diseño de Supabase); la seguridad debe descansar en RLS/privilegios, no en ocultarlas.
- Posible **explotación pasada**: sin registros de auditoría ni de PostgREST consultados, no se puede descartar. Recomendación: revisar `query_logs`/logs de API del Dashboard (retención limitada) y comparar roles/datos con el respaldo.
- Cloudinary de subida sin firmar (P-14) y rutas del cliente están fuera de este documento (ver plan maestro).

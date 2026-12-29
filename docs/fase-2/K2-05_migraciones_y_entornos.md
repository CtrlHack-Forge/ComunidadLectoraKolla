# K2-05 — Estrategia de migraciones y entornos

> **Responsable:** Gera · **Fecha:** 2026-12-24 · **Estado:** PROPUESTA (falta revisarla con Roger).
> Basada en la regla del plan: **nada se cambia a mano en Supabase**; todo entra por un archivo en `supabase/`, con reversión y respaldo previo. Relacionada con D-03 (Supabase CLI) del Plan Maestro.

## 1. Los tres entornos

| Entorno | Web | Base de datos | Datos | Para qué |
|---|---|---|---|---|
| **Local** | `http://localhost:3000` (`npm run dev`) | Supabase local (`supabase start`, necesita Docker) | **Falsos** (`supabase/seed.sql`) | Programar y correr las pruebas de permisos (T1–T20) sin miedo a romper nada |
| **Pruebas (staging)** | Versiones de prueba de Vercel (*preview*, una por rama) | **Un segundo proyecto Supabase gratuito**, p. ej. `kolla-pruebas` | Falsos | Probar una migración tal como irá a producción antes de aplicarla de verdad |
| **Producción** | `https://kolla-beryl.vercel.app` | Proyecto `Kolla` (`qiolmvlqilnxqrbrkzux`) | **Reales** | Usuarios reales. Solo recibe migraciones ya probadas en los dos anteriores |

**Hoy** solo existe producción: las versiones de prueba de Vercel y `localhost` apuntan a la base real. Eso es lo primero que hay que cambiar.

Por qué un segundo proyecto y no *Branching* de Supabase: *Branching* necesita el plan Pro. El plan gratuito permite 2 proyectos activos, así que el de pruebas no cuesta nada. Ojo: los proyectos gratuitos se pausan tras una semana sin uso; el de pruebas puede pausarse sin problema.

### Variables de entorno
| Dónde | `NEXT_PUBLIC_SUPABASE_URL` / `ANON_KEY` |
|---|---|
| `.env.local` (cada uno en su PC) | Las de Supabase local (`supabase status` las muestra) |
| Vercel → *Preview* | Las de `kolla-pruebas` |
| Vercel → *Production* | Las de `Kolla` |

- La clave `service_role` **nunca** va en variables `NEXT_PUBLIC_*` ni en el navegador.
- Al tener `kolla-pruebas`, agregar sus direcciones en su propio *Redirect URLs* (no en el de producción).

## 2. Cómo se hace un cambio en la base (paso a paso)

1. **Crear el archivo:** `supabase migration new <nombre_corto>` → aparece `supabase/migrations/<fecha>_<nombre>.sql`.
2. **Escribir la reversión** en `supabase/rollback/<misma_versión>_<nombre>.down.sql`. Sin reversión no se aprueba.
3. **Probar en local:** `supabase db reset` (recrea la base desde cero con todas las migraciones + `seed.sql`) y correr las pruebas de `supabase/tests/`. Probar también la reversión.
4. **Revisión:** PR hacia `develov`; el otro miembro del equipo lo revisa.
5. **Respaldo de producción** (script de K0-08) y anotar dónde quedó.
6. **Aplicar en pruebas:** `supabase link --project-ref <kolla-pruebas>` + `supabase db push`. Probar la app en la versión de prueba de Vercel.
7. **Aplicar en producción:** `supabase link --project-ref qiolmvlqilnxqrbrkzux` + `supabase db push`. Lo hace una sola persona, avisando al otro.
8. **Anotar** la migración en la tabla de `supabase/README.md` (qué hace, fecha, reversión).

### Reglas
- **Una migración = un cambio** con un objetivo claro. Nunca se edita una migración ya aplicada: se crea otra.
- Cambios de **datos** (borrar cuentas de prueba, limpiar contenido) en migraciones aparte de los cambios de **esquema**, y siempre con respaldo antes.
- Nada de cambios en el *SQL Editor* ni en *Table Editor* del Dashboard. Si hubo que hacer uno en una emergencia, se pasa a migración ese mismo día.
- La configuración de **Auth** (Confirm email, Redirect URLs…) no se puede guardar como migración: cada cambio se anota con fecha y valor anterior en `docs/fases-0-1/F0_K0-07_revision_auth.md` (o el documento que lo reemplace).

## 3. Lo que falta para poder usar esto

| Paso | Tarea | Necesita |
|---|---|---|
| Instalar Supabase CLI y Docker Desktop en el PC de quien haga migraciones | — | Acuerdo del equipo |
| `supabase init` → crea `supabase/config.toml` (no pisa lo que ya hay) | K2-05 | CLI |
| **Esquema base en el repo** (`supabase db dump` del esquema, sin datos) como primera migración, y marcarla como ya aplicada en producción con `supabase migration repair --status applied <versión>` | **K3-02** | Contraseña de la base (la tiene quien hizo K0-08) |
| `supabase/seed.sql` con 2–3 usuarios y contenido **falsos** | K3-02 / K0-09 | — |
| Crear el proyecto `kolla-pruebas` y cargar las variables *Preview* en Vercel | — | Cuenta dueña de Supabase y de Vercel |

Hasta que exista el esquema base (K3-02), `supabase db reset` **no** puede recrear la base: la migración del 12-dic asume que las tablas ya existen.

## 4. Respaldos
- Plan gratuito = **sin copias automáticas**. El respaldo es responsabilidad nuestra (K0-08).
- Respaldo **antes de cada migración a producción**, no solo una vez.
- Se guarda **fuera del repo**, cifrado, y en un segundo lugar (contiene correos y contraseñas cifradas de usuarios reales).

## 5. Decisiones que hay que tomar con Roger
1. ¿Creamos el proyecto `kolla-pruebas`? (Recomendado: sí.)
2. ¿Quién aplica las migraciones en producción? (Recomendado: una sola persona por vez, la que tenga el respaldo a mano.)
3. ¿Instalamos Docker + Supabase CLI los dos, o solo uno?

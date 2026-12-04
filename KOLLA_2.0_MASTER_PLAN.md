# KOLLA 2.0 — PLAN MAESTRO

> **Fuente principal de planificación y seguimiento de Kolla 2.0.**
> Versión del documento: 0.6 (K0-08: script de respaldo corregido y probado localmente; antes 0.5 herramientas PostgreSQL 17.12 descargadas y verificadas, 0.4 herramientas/red/permisos analizados, 0.3 K0-08 preparado, 0.2 cierre de K0-03) · Fecha de auditoría: 2026-11-18 · Rama auditada: `CORRECCIONES` (commit `9fb97a7`, árbol limpio).
> Este documento fue generado en **modo solo lectura**: no se programó, instaló, migró ni eliminó nada, ni en el repositorio ni en Supabase.

## ESTADO ACTUAL (2026-11-18, v0.2) — leer antes que nada

| Punto | Estado vigente |
|---|---|
| Supabase "Kolla" (`qiolmvlqilnxqrbrkzux`) | **ACTIVO** (`ACTIVE_HEALTHY`). Reactivado con autorización del usuario. *(Las menciones a "INACTIVO/pausado" más abajo describen el estado anterior y se conservan como historial.)* |
| Datos | **Hay datos reales**: 8 perfiles (6 usuarios Auth reales + 2 *seed*), 11 historias, 11 capítulos, 26 etiquetas, 5 registros de progreso. |
| Respaldo | **Parcial**: JSON de 7 tablas en `D:\VEXORA\FOREGE\backups\kolla-supabase-2026-11-18\` (verificado contra la BD): **cubre todo el contenido de `public`**. **No es un respaldo completo de PostgreSQL**: falta el esquema `auth` (6 usuarios con hashes de contraseña) y un DDL ejecutable. |
| **K0-08** (v0.6) | **EN CURSO — herramientas LISTAS y scripts CORREGIDOS; falta ejecutar el respaldo (requiere tu contraseña).** *Error del 2026-11-18 en `-ConnectOnly` (host/usuario llegaron vacíos y PowerShell 5.1 elimina los argumentos vacíos): causa reproducida, scripts corregidos y probados localmente sin conectar a Supabase (ver `docs/db/backup/K0-08_RESPALDO_COMPLETO.md` §0.7).* Zip oficial PostgreSQL 17.12 descargado y **verificado** (SHA-256 coincide con el publicado por EDB; ejecutables con firma digital válida de EnterpriseDB). Extraído en `D:\tools\postgresql-17.12\` (solo `bin`, `lib`, `share`, licencias; 136,7 MB). `pg_dump`, `pg_restore`, `psql`, `initdb`, `pg_ctl` y `postgres` responden **17.12** (solo `--version`). Sin servicio, sin cambios en PATH ni registro. **No se ha conectado a Supabase ni se ha hecho respaldo/restauración.** Plan **Free sin respaldos automáticos (confirmado)**; la conexión directa es IPv6 y este PC no tiene IPv6 → se usa el **Session pooler**. |
| K0-02 | **Completada con limitaciones** (reactivación + respaldo lógico parcial). |
| K0-03 | **Completada con limitaciones registradas** (ver §02.9 y §17): esquema, políticas, funciones, permisos y asesores documentados en `docs/db/`. Siguen sin verificarse: configuración de Auth/PostgREST, Edge Functions y la reproducción real de las vulnerabilidades. |
| Riesgos críticos | S-01, S-02, S-03 y los nuevos S-11, S-12 (ver `docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md`). **Ninguno corregido.** |
| **Congelación de funcionalidades** | **Las nuevas funcionalidades de Kolla 2.0 (Fases 4–6 y cualquier cambio de modelo de datos no relacionado con seguridad) están BLOQUEADAS hasta resolver los riesgos críticos.** Solo se permiten tareas de auditoría, documentación y las migraciones de seguridad que el usuario apruebe expresamente. |

## Convenciones de este documento

| Etiqueta | Significado |
|---|---|
| **HECHO VERIFICADO** | Comprobado leyendo archivos del repositorio (se cita ruta). |
| **HIPÓTESIS** | Inferencia razonable que requiere comprobación. |
| **PROPUESTA** | Idea o diseño sugerido; **no está aprobado**. |
| **DECISIÓN PENDIENTE** | Requiere respuesta humana antes de programar. |

Estados de hallazgo: `IV` Implementado y verificado · `INV` Implementado, no verificado · `PI` Parcialmente implementado · `PD` Pendiente de desarrollo · `OBS` Obsoleto / candidato a eliminación · `ND` No determinado.

> **Alcance de "verificado".** Aquí "verificado" significa *verificado por lectura de código*. **No se ejecutó** `npm run build`, `lint`, `tsc` ni la aplicación, y **no se accedió a la base de datos remota** (ver §02.6). Nada se declara "funcionando en producción".

## Índice

1. [Resumen ejecutivo](#01-resumen-ejecutivo)
2. [Auditoría del sistema actual](#02-auditoría-del-sistema-actual)
3. [Problemas y deuda técnica](#03-problemas-y-deuda-técnica)
4. [Visión funcional de Kolla 2.0](#04-visión-funcional-de-kolla-20)
5. [Análisis de reutilización](#05-análisis-de-reutilización)
6. [Arquitectura conceptual propuesta](#06-arquitectura-conceptual-propuesta)
7. [Modelo de datos conceptual](#07-modelo-de-datos-conceptual)
8. [Diseño UX/UI](#08-diseño-uxui)
9. [Backlog maestro](#09-backlog-maestro)
10. [Roadmap por fases](#10-roadmap-por-fases)
11. [Plan de implementación incremental](#11-plan-de-implementación-incremental)
12. [Estrategia de pruebas](#12-estrategia-de-pruebas)
13. [Riesgos y mitigaciones](#13-riesgos-y-mitigaciones)
14. [Registro de decisiones](#14-registro-de-decisiones)
15. [Preguntas pendientes](#15-preguntas-pendientes)
16. [Checklist de ejecución](#16-checklist-de-ejecución)
17. [Seguimiento del progreso](#17-seguimiento-del-progreso)
18. [Próxima acción recomendada](#18-próxima-acción-recomendada)
19. [Anexo: Procedimiento obligatorio para ejecutar el plan](#19-anexo-procedimiento-obligatorio-para-ejecutar-el-plan)

---

## 01. Resumen ejecutivo

### 1.1 Estado del proyecto (HECHO VERIFICADO)

- Aplicación web **Next.js 15.5.27 (App Router, Turbopack) + React 19.1.0 + TypeScript + Tailwind 4**, con **Supabase** (Auth + Postgres) como backend, **Cloudinary** (subida de portadas sin firmar) y **Vercel** como despliegue (`.vercel/` presente). Fuente: `package.json`, `src/lib/*`, `.vercel/`.
- Repositorio: 213 archivos versionados, ≈18.600 líneas en `src/**/*.{ts,tsx,jsx,css}` (sin contar archivos con espacios en el nombre), 24 páginas (`page.tsx`) y 2 route handlers (`/api/library/meta`, `/auth/callback`). Historial: 168 commits.
- Existe un **núcleo funcional por lectura de código**: registro/login (email y Google), biblioteca con filtros, ficha de historia, lector con progreso, "Mis historias", gestión de capítulos y etiquetas, edición de perfil.
- Existe un **sistema visual "Kolla v2"** (claro/oscuro) introducido en los últimos commits (`f9c8894`, `62a8b4b`), aún con restos de estilos anteriores.
- **No hay**: pruebas automatizadas, CI, migraciones SQL, middleware de protección de rutas, ni backend para IA. El esquema de BD solo puede *inferirse* del código.
- ~~**Proyecto Supabase remoto "Kolla" figura como INACTIVO (pausado)**... tablas, RLS y Storage sin verificar.~~ **[SUPERADO 2026-11-18]** El proyecto fue reactivado con autorización del usuario y está `ACTIVE_HEALTHY`; esquema, RLS, funciones y permisos se verificaron en solo lectura (§02.8, §02.9, `docs/db/`). *(Texto original conservado como historial: «No se reactivó (sería una acción sobre el entorno remoto). Por tanto, tablas, RLS y Storage están sin verificar».)*

### 1.2 Objetivo de Kolla 2.0 (PROPUESTA)

Evolucionar Kolla de "biblioteca + gestor de historias" a un **ecosistema literario con dos espacios conectados bajo una sola cuenta**: *Espacio del escritor* (crear, organizar, publicar) y *Espacio del lector* (descubrir, leer, escuchar, organizar), con capas opcionales (IA, gamificación, narración).

### 1.3 Estrategia general (PROPUESTA)

1. **Estabilizar antes de expandir**: corregir rutas rotas, seguridad (RLS/roles), deuda de configuración y falta de pruebas.
2. **Capturar el esquema real** en migraciones versionadas antes de tocar datos.
3. **Un solo modelo de identidad** (cuenta única, capacidades en vez de roles excluyentes).
4. **Separar "trabajo" de "publicado"** desde el modelo de datos (privado por defecto).
5. **Entregas pequeñas y reversibles**, cada una con evidencia de aceptación.
6. **IA y narración al final**, tras definir costos, derechos y proveedores.
7. Mantener el stack base (Next.js + React + Supabase) **provisionalmente**; reevaluar si surgen límites (p. ej. audio, jobs largos de IA).

---

## 02. Auditoría del sistema actual

### 02.1 Stack y dependencias (`package.json`)

| Elemento | Hallazgo | Estado |
|---|---|---|
| Framework | `next 15.5.27`, `react/react-dom 19.1.0`, scripts `dev`/`build` con `--turbopack`, `start`, `lint` | IV |
| Estilos | Tailwind 4 (`@tailwindcss/postcss`), `tw-animate-css`, CSS Modules y CSS planos por módulo | IV |
| UI | Radix (`@radix-ui/*`, `radix-ui`), `class-variance-authority`, `tailwind-variants`, `lucide-react`, componentes estilo shadcn/animate-ui | IV |
| Animación | `gsap`, `motion`, y uso de `framer-motion` **sin estar declarada** (solo llega como dependencia transitiva de `motion`; `package-lock.json` línea ~6041) | IV (riesgo) |
| Backend | `@supabase/supabase-js`, `@supabase/ssr` | IV |
| Firebase | `firebase ^12.5.0` declarada; `src/lib/firebase.ts` **no es importado por ningún otro archivo** | OBS |
| Pruebas | Ninguna dependencia ni carpeta de tests | IV (ausencia) |
| README | Dice "React 18" y "CSS Modules"; real: React 19 + Tailwind 4. Contiene plantilla por defecto de create-next-app | OBS |
| Versión Node/CI | No hay `engines`, `.nvmrc` ni workflows | IV (ausencia) |

### 02.2 Rutas (`src/app`)

| Ruta | Archivo | Estado | Nota |
|---|---|---|---|
| `/` | `app/page.tsx` | INV | Redirige a `/biblioteca` si hay sesión; muestra `"Loading..."` plano mientras carga |
| `/login`, `/register`, `/reset`, `/auth/update-password` | `app/*/page.tsx` + `modules/log_in`, `registro`, `reset` | INV | Flujos de email y Google |
| `/auth/callback` | `app/auth/callback/route.ts` | PI | Redirige a `/dashboard` (inexistente) si rol = author |
| `/biblioteca` | `modules/biblioteca/biblioteca.tsx` | INV | Lee la vista `vw_library_books` |
| `/biblioteca/ver-info/[id]` | `modules/biblioteca/pages/VerInfoHistoria.tsx` | INV | Historia, autor, tags, capítulos |
| `/biblioteca/leer?storyId=` | `modules/biblioteca/pages/leer.tsx` | PI | Lector; progreso en localStorage + `reading_progress` |
| `/biblioteca/obra/[id]` | `app/biblioteca/obra/[id]/page.tsx` | OBS | Página mínima, estilos inline, vuelca JSON de error al usuario; duplica a `ver-info` |
| `/genres/[id]/[slug]` | `app/genres/...` | ND | No inspeccionada en profundidad |
| `/escritura/mis-historias` | `modules/escritura/misHistorias.tsx` | INV | CRUD de historias + borrado lógico vía RPC |
| `/escritura/capitulos/[id]` , `/new`, `/[chapterId]/editar` | `modules/escritura/pages/*` | PI | Funciona sobre `chapters`; el corrector IA llama a un endpoint inexistente |
| `/perfil` | `modules/perfiles/EditProfilePage.tsx` | INV | Edición de perfil |
| `/community/autores`, `/eventos`, `/premios` | `modules/community/*` | ND | Contenido probablemente estático (no verificado) |
| `/community/embajadores` | **no existe ruta**, pero el header enlaza (`components/header/data.ts`) y existe `modules/community/Embajadores.tsx` | PI (enlace roto) | |
| `/acerca-de`, `/ayuda`, `/desarrolladores`, `/privacidad`, `/terminos-condiciones` | `modules/landing/Pages/*` | INV | Páginas informativas |
| `/test-signup` | `app/test-signup/page.tsx` | OBS | Página de prueba con email fijo y `alert()` desplegable en producción |
| `/admin` | **no existe ruta**; `modules/admin/AdminPanelPage.tsx` huérfano | PI | Sin enrutar ni proteger |
| `/dashboard` | **no existe** (referenciado en `auth/callback/route.ts:39` y `RegisterForm.tsx:90`) | Ruta rota | |
| `/api/library/meta` | `app/api/library/meta/route.ts` | INV | Lista géneros y tags |
| `/api/ai/correct` | **no existe** (usado por `AITextCorrector.tsx:11`, `CreaCapitulos.tsx:147`) | PD | |
| `/api/stories/[id]/toggle` | **no existe** (usado en `escritura/pages/capitulos.tsx:431`; hay *fallback* a update directo) | PD | |

Middleware / guardas de ruta: **no existe** `middleware.ts` (ni raíz ni `src/`). Toda la protección es del lado cliente. (IV)

### 02.3 Autenticación

- **Supabase Auth** es el proveedor activo: `AuthContext` (`src/context/AuthContext.tsx`) usa `getSession` + `onAuthStateChange`; email/contraseña y Google OAuth. (IV)
- `src/services/auth.ts`: `registerUser` guarda `role: 'reader' | 'author'` en `user_metadata`; `signInWithGoogle` **construye a mano la URL de Supabase con el ID del proyecto *hardcodeado*** y guarda `preferred_role` en `localStorage`. (IV)
- `auth/callback/route.ts` intercambia el código en el servidor (cookies) y lee `preferred_role` desde una **cookie**, pero `signInWithGoogle` lo escribe en **localStorage**: el valor nunca llega a la cookie. (IV — incoherencia; HIPÓTESIS: el rol nunca se aplica en el callback)
- **Cuatro** maneras de crear un cliente Supabase: `lib/supabase.ts`, `lib/supabaseClient.ts` (singleton), `services/auth.ts` (`createBrowserClient`), y uno inline en `biblioteca/obra/[id]/page.tsx`. Mezcla de sesión en `localStorage` (supabase-js) y cookies (`@supabase/ssr`). (IV; consecuencias: HIPÓTESIS)
- `lib/firebase.ts` contiene configuración de Firebase *hardcodeada* (proyecto `kolla2`) y **no se usa**. (IV)
- Roles: el registro usa `reader|author`; el panel admin usa `reader|editor|admin` sobre `profiles.role`. **Dos taxonomías incompatibles.** (IV)

### 02.4 Supabase: lo que el código revela del esquema (inferido en la primera auditoría; **contrastado después con la BD real: ver §02.8, §02.9 y `docs/db/`**)

| Objeto | Evidencia en código | Estado |
|---|---|---|
| `profiles` (id, username, display_name, email, avatar_url, bio, role, is_active, created_at, updated_at) | `EditProfilePage.tsx:46`, `AdminPanelPage.tsx` | INV |
| `stories` (id, title, description, cover_url, author_id, status, updated_at, borrado lógico) | `misHistorias.tsx`, `capitulos.tsx`, `VerInfoHistoria.tsx` | INV |
| `chapters` (id, story_id, chapter_number, title, summary, content, is_published, published_at, created_at, updated_at) | `editarCapitulo.tsx:53` | INV |
| `tags` (id, name, type = `genre`\|`tag`) | `api/library/meta`, `ChipEditor.tsx`, `capitulos.tsx` | INV |
| `story_tags` (story_id, tag_id) | `capitulos.tsx:216,287` | INV |
| `reading_progress` (user_id, story_id, chapter_id, percentage; `onConflict: 'user_id,story_id'`) | `leer.tsx:96` | INV (requiere constraint único; no verificado) |
| Vista `vw_library_books` | `biblioteca.tsx:68` | INV |
| RPC `soft_delete_story_and_chapters(p_story_id)` | `misHistorias.tsx:236` | INV |
| Storage de Supabase | **Ningún uso** (`.storage` sin coincidencias) | IV (ausencia) |
| Migraciones SQL / carpeta `supabase/` | **No existen en el repo** | IV (ausencia) |
| Políticas RLS | *(Primera auditoría: desconocidas.)* **Ahora verificadas: 51 políticas** en 10 tablas; 3 tablas sin RLS → `docs/db/02_policies.md`. Código cliente hace `insert/update/delete` directos sobre `tags`, `story_tags`, `stories`, `chapters`, `profiles` | IV |

### 02.5 Módulos funcionales

| Módulo | Ruta de código | Estado | Observaciones |
|---|---|---|---|
| Landing | `modules/landing/` (Hero, BookGallery, BookShelves, comentSection) | INV | Reutiliza `DomeGallery`, `ChromaGrid`; datos probablemente estáticos |
| Biblioteca (catálogo) | `modules/biblioteca/` | INV | Filtros por género/tag, búsqueda con debounce, `BookCard` con `<img>` (pendiente en `TODO.md`) |
| Lector | `modules/biblioteca/pages/leer.tsx` | PI | Pide `chapters.select('*')` por `story_id` **sin filtrar `is_published`** → depende de RLS para no filtrar borradores. Tema propio (`lectorTheme` + `data-theme`) distinto del proveedor global |
| Progreso de lectura | `leer.tsx:84-110` | PI | Doble persistencia (localStorage + tabla); sin pantalla de "continuar leyendo" ni biblioteca personal |
| Escritura (historias/capítulos) | `modules/escritura/` | INV | Editor de capítulos como texto; ChipEditor para géneros/tags; subida de portada a Cloudinary |
| Corrector IA | `modules/escritura/components/AITextCorrector.tsx` | **PD (solo UI)** | Llama a `/api/ai/correct`, que no existe |
| Perfiles | `modules/perfiles/EditProfilePage.tsx` | INV | |
| Admin | `modules/admin/AdminPanelPage.tsx` | PI | Lista usuarios, activa/desactiva, cambia rol **desde el cliente**; sin ruta ni guarda |
| Comunidad | `modules/community/` | ND | Autores, eventos, premios, embajadores |
| Escritura colaborativa | `modules/escritura-colaborativa/EscrituraColaborativa.tsx` | OBS | Componente vacío (stub) + `.gitkeep` |
| Datos mock | `modules/escritura/storiesData.ts` | OBS | No importado en ninguna parte |
| Gamificación, narración, universos, personajes, colecciones, moderación | — | PD | No existe nada |

### 02.6 Qué se pudo y qué no se pudo verificar

> **Actualización 2026-11-18:** la columna derecha describe la situación de la *primera auditoría*. Desde entonces se verificaron esquema, restricciones, vistas, funciones, **RLS**, permisos y asesores (ver §02.9). **Siguen sin verificar:** configuración de Auth/PostgREST, Edge Functions, Cloudinary, despliegue Vercel, `build/lint/tsc` y la reproducción real de las vulnerabilidades.

| Verificable localmente (hecho) | Requiere comprobación posterior |
|---|---|
| Estructura, dependencias, rutas, consultas del cliente, estilos | Esquema real, constraints, índices, vistas, funciones (`vw_library_books`, RPC) |
| Ausencia de migraciones, tests, CI, middleware | **Políticas RLS** y permisos de `profiles.role` |
| Referencias a endpoints inexistentes | Configuración de Auth (Google, redirect URLs, confirmación de email) |
| Config Firebase/Cloudinary hardcodeada | Preset de Cloudinary (restricciones) y cuotas |
| | `npm run build` / `lint` / `tsc` en estado actual (el commit `1510d19` afirma que el build pasó; **no re-ejecutado**) |
| | Estado real del despliegue Vercel y variables de entorno |

Se leyó únicamente los **nombres** de variables en `.env.local`, nunca sus valores. El archivo está ignorado por git (`.env*` en `.gitignore`).

### 02.7 Estilos y diseño

- `src/app/globals.css` (165 líneas): tokens `--kolla-*` para claro/oscuro con `[data-theme]`; es el CSS referenciado por `components.json`. (IV)
- `src/styles/globals.css` (128 líneas): segundo global, referenciado solo por `luxe.json`. (IV, OBS probable)
- CSS repartido en **mezcla de tres estrategias**: Tailwind, CSS Modules (`*.module.css`) y CSS planos por módulo (`modules/*/styles/*.css`). (IV)
- Tema: `lib/theme-provider.tsx` global + lógica propia del lector. (IV)
- Documentos de diseño superpuestos en la raíz: `PALETA_KOLLA.md`, `CAMBIOS_REDISING.md`, `REDISING_INSTRUCCIONES.md`, `Kolla_Actualizacion_Paleta_y_Diseno.md`, `Kolla_Identidad_Visual_y_Diseno_UI_v2.md` (los dos últimos tienen el mismo tamaño pero **contenido distinto**). (IV)
- Archivos sueltos: `de48178f-…png` (1,8 MB) en la raíz; `next.config.js` **y** `next.config.ts` coexisten. (IV)

---

## 03. Problemas y deuda técnica

Gravedad: **Crítica** (riesgo de seguridad/pérdida de datos), **Alta**, **Media**, **Baja**.

| ID | Problema | Impacto | Gravedad | Evidencia | Tipo |
|---|---|---|---|---|---|
| P-01 | **Esquema y RLS no versionados**; el schema solo vive en el proyecto remoto *(estaba pausado; hoy activo)* | Imposible reproducir entorno, auditar seguridad o recuperar | **Crítica** | No existe `supabase/` ni `*.sql`; `list_migrations` vacío; ahora documentado en `docs/db/` (solo documentación, no migración) | Hecho |
| P-02 | **Escrituras directas desde el cliente** a `profiles` (incl. `role`, `is_active`), `tags`, `stories`, `chapters`; la seguridad depende 100 % de RLS desconocida | Posible escalada de privilegios / manipulación de datos | **Crítica** | `AdminPanelPage.tsx` (`update({role})`), `EditProfilePage.tsx:115`, `ChipEditor.tsx:66` | Hecho (código) / Hipótesis (explotabilidad) |
| P-03 | Lector pide capítulos sin filtrar `is_published` | Posible fuga de borradores si RLS no lo impide | **Crítica** (hasta verificar) | `leer.tsx:58-62` | Hecho / Hipótesis |
| P-04 | Sin middleware ni guardas de ruta; panel admin sin ruta ni verificación de rol en servidor | Rutas de escritura/perfil accesibles sin sesión (solo UI cliente) | Alta | No existe `middleware.ts` | Hecho |
| P-05 | Dos taxonomías de roles (`reader/author` vs `reader/editor/admin`) y `role` en `user_metadata` (editable por el usuario en Supabase Auth) | Conflicto con "cuenta única"; no usar `user_metadata` para autorización | Alta | `services/auth.ts`, `AdminPanelPage.tsx` | Hecho |
| P-06 | Redirección a `/dashboard` inexistente (autores → 404) | Flujo de registro roto para autores | Alta | `auth/callback/route.ts:39`, `RegisterForm.tsx:90` | Hecho |
| P-07 | `preferred_role` escrito en localStorage y leído como cookie | Rol preferido nunca se aplica | Media | `services/auth.ts` vs `auth/callback/route.ts` | Hecho |
| P-08 | Funcionalidad IA es solo UI: endpoint `/api/ai/correct` inexistente; usuario ve herramienta que falla | Promesa incumplida; error 404 visible | Alta | `AITextCorrector.tsx`, `CreaCapitulos.tsx:143-147`, `editarCapitulo.tsx:228` | Hecho |
| P-09 | Endpoint `/api/stories/[id]/toggle` inexistente (existe fallback) | Código muerto/ruido; comportamiento ambiguo | Media | `capitulos.tsx:431` | Hecho |
| P-10 | Enlace del header a `/community/embajadores` sin ruta | 404 en navegación principal | Media | `header/data.ts` | Hecho |
| P-11 | `/test-signup` desplegable | Superficie de abuso (crea usuarios, `alert`) | Media | `app/test-signup/page.tsx` | Hecho |
| P-12 | ID de proyecto Supabase *hardcodeado* y configuración Firebase pública en código; Firebase sin uso | Entornos acoplados; peso de dependencia; confusión de proveedor | Media | `services/auth.ts`, `lib/firebase.ts` | Hecho |
| P-13 | Cuatro clientes Supabase y mezcla localStorage/cookies | Sesiones inconsistentes en SSR; bugs de auth difíciles de reproducir | Media | ver §02.3 | Hecho / Hipótesis (efecto) |
| P-14 | Subida a Cloudinary sin firmar, con `console.log` de depuración y *preset* por defecto en código | Abuso de cuota/almacenamiento; ruido | Media | `lib/cloudinaryClient.ts` | Hecho |
| P-15 | Sin pruebas ni CI; `TODO.md` pide "Run ESLint / test the app" sin cerrar | Regresiones invisibles al evolucionar | Alta | Ausencia de tests/workflows | Hecho |
| P-16 | `framer-motion` usada sin declarar; también `motion` y `gsap` (tres librerías de animación) | Rotura ante cambio de dependencias; peso | Media | 8 archivos importan `framer-motion` | Hecho |
| P-17 | Configuración duplicada: `next.config.js`/`.ts`, dos `globals.css`, `luxe.json` | Ambigüedad de configuración; `images.domains` está obsoleto en Next 15 | Media | Raíz | Hecho |
| P-18 | Tres estrategias de CSS conviviendo + restos de estilos previos al rediseño | Inconsistencia visual, coste de mantenimiento | Media | §02.7 | Hecho |
| P-19 | Tema duplicado (global y propio del lector) | Modo oscuro/claro incoherente en lectura | Media | `leer.tsx:30-40` vs `theme-provider.tsx` | Hecho |
| P-20 | Módulos/archivos muertos: `escritura-colaborativa` (vacío), `storiesData.ts`, `/biblioteca/obra/[id]` duplicada, docs de diseño solapados, PNG suelto | Confusión y peso | Baja | §02.5/02.7 | Hecho |
| P-21 | Etiquetas (`tags`) creables por cualquier usuario autenticado sin moderación (inferido) | Contaminación del catálogo | Media | `ChipEditor.tsx:66`, `capitulos.tsx:276` | Hecho (código) / Hipótesis (RLS) |
| P-22 | `README.md` desactualizado (React 18, CSS Modules, plantilla por defecto) | Onboarding erróneo | Baja | `README.md` | Hecho |
| P-23 | Home muestra `"Loading..."` sin estilo y redirige en cliente; sin SSR de sesión | Parpadeo y mala primera impresión | Baja | `app/page.tsx` | Hecho |
| P-24 | `<img>` en lugar de `next/image` en `BookCard`; sin evaluación de rendimiento móvil | LCP/ancho de banda | Baja | `TODO.md`, `BookCard.tsx` | Hecho |
| P-25 | 7 usos de `as any`/`ts-ignore`/`eslint-disable` y 6 `console.log` en `src` | Deuda menor | Baja | grep | Hecho |
| P-26 | Seguridad de contenido: el contenido de capítulos se renderiza como texto/HTML sin política definida | Posible XSS si se admite HTML/Markdown en el futuro | Media | `leer.tsx` (no auditado a fondo) | Hipótesis |

---

### 02.8 Actualización 2026-11-18 — Verificación del Supabase remoto (HECHO VERIFICADO, solo lectura)

El proyecto "Kolla" fue reactivado con autorización del usuario y se inspeccionó **sin modificar nada**. Respaldo en `D:\VEXORA\FOREGE\backups\kolla-supabase-2026-11-18\` (fuera del repo; ver su README para límites: no es un pg_dump y no incluye `auth.users`).

**Datos reales:** 8 profiles, 11 stories, 11 chapters, 26 tags, 11 story_tags, 5 reading_progress, 6 writing_progress, 6 usuarios en `auth.users`, 0 objetos en Storage. `list_migrations` = vacío (confirma que el esquema nunca se versionó). Hay usuarios y obras reales (no solo pruebas) y además 2 perfiles *seed* (`autor@demo.local` con rol `admin`, `lector@demo.local`).

**Esquema:** además de lo inferido existen `writing_progress`, `chapter_drafts`, `suggestions`, `suggestion_applies`, `reading_lists`, `reading_list_items`, `pending_reads`, `notifications` (vacías, sin código cliente que las use — salvo `writing_progress`, mantenida por trigger). `reading_progress` tiene PK `(user_id, story_id)`: el `upsert` del lector es válido. `profiles` incluye columnas `password_hash`, `provider`, `provider_id`. Funciones: `soft_delete_story_and_chapters`, `create_chapter`, `soft_delete_story`, `handle_auth_user_insert` (trigger que crea `profiles` al registrarse), triggers de slug y de `writing_progress`. Vista `vw_library_books` confirmada.

**Hallazgos de seguridad (por lectura de políticas y funciones; NO se probó explotación):**

| ID | Hallazgo | Evidencia | Gravedad |
|---|---|---|---|
| S-01 | `profiles_update_own` permite a cada usuario actualizar **su propia fila completa**, incluida la columna `role`. Varias políticas (`stories`, `chapters`, `notifications`) tratan `profiles.role = 'admin'/'moderator'` como autoridad. → **escalada de privilegios probable** | políticas `profiles_update_own`, `stories_update_author_admin`, `chapters_*_admin` | **Crítica** |
| S-02 | `public_select_published_chapters` otorga lectura pública de **todos** los capítulos de una historia con `status='published'`, aunque el capítulo tenga `is_published=false`. Hoy hay capítulos en borrador (4 y 5) de la historia publicada "La adicción más poderosa" → **borradores legibles por cualquiera** | política `public_select_published_chapters` (OR con las demás) | **Crítica** |
| S-03 | `soft_delete_story_and_chapters(p_story_id)` es `SECURITY DEFINER` y **no comprueba autoría**: cualquier rol con `EXECUTE` podría marcar como borrada cualquier historia. (No se verificaron los privilegios `EXECUTE`.) | definición de la función | **Crítica (por verificar EXECUTE)** |
| S-04 | RLS **deshabilitado** en `writing_progress`, `suggestions`, `suggestion_applies` (expuestas a la clave anónima) | `list_tables`, aviso del propio Supabase | Alta |
| S-05 | Decenas de políticas redundantes y solapadas en `chapters` (≈20) y `stories`; algunas contradictorias (`chapters_insert_fn_only` = `false` junto a `authors can insert chapters`; `story_tags_block_writes` junto a `allow_manage_story_tags`). Imposible razonar el efecto sin auditoría | `pg_policies` | Alta |
| S-06 | `tags`: cualquier usuario autenticado puede insertar; el resto de la política admin usa un claim JWT `user_role` que el código no establece | `allow_insert_tags`, `tags_admin_write` | Media |
| S-07 | `profiles_select_own`: solo se ve el propio perfil. `VerInfoHistoria.tsx` consulta `profiles` de otros autores → probablemente devuelve vacío salvo vía la vista | política + código | Media (HIPÓTESIS) |
| S-08 | Valores de `role` inconsistentes: default `'reader'`, seeds `'user'`/`'admin'`; políticas esperan `admin`/`moderator`; UI admin ofrece `reader/editor/admin` | datos + políticas + código | Media |
| S-09 | Columna `profiles.password_hash` sin uso aparente (0 filas pobladas) | esquema | Baja |
| S-10 | Funciones sin `search_path` fijado (`create_chapter` es `SECURITY DEFINER` sin `SET search_path`) | definiciones | Media |

> *(Nota original, histórica: «los advisors no se ejecutaron todavía». **Superado:** se ejecutaron el 2026-11-18, ver §02.9.)*
> **Hasta resolver S-01/S-02/S-03 no se debe añadir funcionalidad nueva.** Esta es la prioridad real de la Fase 3 y justifica adelantar K3-03 (RLS) a primer lugar. Las correcciones requieren migraciones y **aprobación explícita** antes de aplicarse.

### 02.9 Cierre de K0-03 — correcciones y ampliaciones a §02.8 (2026-11-18, solo lectura)

Documentación generada: `docs/db/` (README, 01_schema, 02_policies, 03_functions_triggers_views, 04_privileges, 05_advisors) y `docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md`.

**Correcciones a §02.8 (lo que cambió al verificar el catálogo):**

| Punto de §02.8 | Estado actual |
|---|---|
| S-03 «no se verificaron los privilegios EXECUTE» | **Verificado**: `PUBLIC`, `anon`, `authenticated` y `service_role` tienen EXECUTE; la función es SECURITY DEFINER propiedad de `postgres` (**BYPASSRLS**), sin comprobación interna → riesgo **confirmado a nivel de catálogo** (no ejecutado). El asesor 0028 lo corrobora (invocable por REST sin sesión). |
| S-01 «escalada probable» | Confirmado que `authenticated` tiene UPDATE de tabla (sin GRANT por columna), no hay triggers en `profiles` y la política no limita columnas. La **escalada efectiva** sigue sin reproducirse. No existe ningún admin real (solo un perfil *seed* sin usuario Auth) y no hay evidencia de uso indebido, aunque no hay auditoría histórica. |
| S-02 «posible exposición» | Confirmado por análisis de las 12 políticas SELECT: `public_select_published_chapters` es la única que lo permite; hay **2 capítulos no publicados en 1 historia publicada**; además el trigger publica la historia en cuanto se publica un capítulo, así que es el **flujo normal**. No ejecutado. |
| S-04 «RLS deshabilitado» | Confirmado (`writing_progress` 6 filas reales; `suggestions*` vacías). **Ojo:** activar RLS sin antes ajustar `fn_refresh_writing_progress` rompería el alta de capítulos. |
| S-05 «≈20 políticas» | Precisión: `chapters` tiene **18** (12 SELECT); total **51**. |
| S-10 | 9 funciones sin `search_path` (asesor 0011). |

**Riesgos nuevos hallados:**

| ID | Hallazgo | Certeza | Gravedad |
|---|---|---|---|
| S-11 | `vw_library_books` (SECURITY DEFINER, sin WHERE) expone metadatos de historias `draft`/`deleted` (7 de 11 filas) y de sus autores a `anon`; la app filtra solo en el cliente | Catálogo + definición | Alta |
| S-12 | `create_chapter`: con `auth.uid()` NULL (anon) la validación de autoría no se dispara (comparación a NULL) → inserción en historias ajenas | Análisis estático + EXECUTE a anon | Crítica |
| S-13 | `anon`/`authenticated` con INSERT/UPDATE/DELETE/TRUNCATE en todas las tablas; *default privileges* abiertos a objetos futuros | Catálogo | Alta |
| S-14 | Leaked password protection desactivada | Asesor | Media |
| S-15 | El borrado lógico no oculta capítulos (`chapters` sin `deleted_at`) | Análisis estático | Media (latente) |

**Verificado además:** 0 buckets/políticas de Storage; 2 perfiles *seed* sin usuario Auth; `profiles.id` sin FK a `auth.users`; no existe hook `custom_access_token`; `tags_admin_write` depende de un claim JWT `user_role` que ningún hook SQL define.

**Incógnitas registradas (no resueltas, no bloquean el cierre de K0-03 pero sí la aplicación de correcciones):**
1. Configuración de Auth (proveedores, redirect URLs, confirmación de email) y de PostgREST (schemas expuestos) → tarea **K0-07**.
2. Edge Functions, secretos y cron → K0-07.
3. Respaldo **completo** de PostgreSQL → **K0-08**.
4. **Reproducción controlada** de S-01/S-02/S-03/S-11/S-12 en entorno aislado con datos sintéticos → **K0-09**.
5. Historial de uso indebido (logs de API) → K0-07.

---

## 04. Visión funcional de Kolla 2.0

### 04.1 Principio rector (PROPUESTA)
Una **sola cuenta** con dos "espacios" navegables. No hay rol exclusivo: toda persona puede leer y escribir. Las capas avanzadas (IA, gamificación, inmersión, narración) son **opt-in por usuario**.

### 04.2 Espacio del escritor (PROPUESTA)

- **Taller creativo** (A): escritura libre *o* estructurada (nunca impuesta); historias independientes; proyectos; fichas de personajes; lugares y mapas; cronologías; relaciones entre elementos; notas; plantillas opcionales.
- **Organización** (B): colecciones, sagas/series, universos compartidos, asociación historia ↔ proyecto ↔ universo; recursos privados con **versión pública controlada**; publicación selectiva anti-spoilers.
- **Asistente IA** (C, *pendiente*): ortografía/gramática, estilo, coherencia, contradicciones, consulta contextual; el autor siempre decide.
- **Narrador** (F, *pendiente*): configuración de voces y pronunciaciones por el autor.

### 04.3 Espacio del lector (PROPUESTA)

- **Biblioteca personal**, **catálogo tradicional** (existente), **estanterías virtuales** con inmersión ligera y desactivable, personalización de lectura, descubrimiento/recomendaciones, exploración de universos publicados, progreso.
- **Gamificación** (E) opcional; **narración** (F) por capítulo.

### 04.4 Funcionalidades compartidas
Perfil único, tema claro/oscuro, notificaciones, accesibilidad, búsqueda, administración y moderación (H).

### 04.5 Principios de diseño y producto (acordes a las restricciones del encargo)

1. Privado por defecto; publicar es una acción explícita y reversible.
2. Contenido de trabajo ≠ contenido publicado (modelo de datos separado).
3. Sin roles excluyentes; capacidades derivadas de datos (p. ej. "tiene obras").
4. Nada de gamificación/inmersión/IA obligatoria.
5. Rendimiento, accesibilidad, seguridad y mantenibilidad por encima de efectos visuales.
6. Sin microservicios; módulos dentro del monolito Next.js.
7. Ninguna funcionalidad nueva se considera aprobada hasta registrarse en §14.

---

## 05. Análisis de reutilización

| Módulo / activo | Decisión (PROPUESTA) | Justificación |
|---|---|---|
| Next.js 15 + React 19 + Tailwind 4 | **Conservar** | Stack actual y vigente; build declarado funcional en `1510d19` (sin re-verificar) |
| Supabase Auth (email + Google) | **Conservar / modificar** | Cuenta única; consolidar clientes; mover autorización fuera de `user_metadata` |
| `AuthContext` | **Modificar** | Añadir perfil/capacidades; soportar SSR con `@supabase/ssr` |
| `lib/supabase.ts`, `supabaseClient.ts`, `services/auth.ts` | **Reemplazar** por un par `client`/`server` único | P-13 |
| `lib/firebase.ts` + dependencia `firebase` | **Eliminar** (tras confirmar que no hay uso externo) | Sin referencias; reduce superficie |
| `middleware.ts` | **Crear** (nuevo) | P-04 |
| Biblioteca (`modules/biblioteca`) | **Conservar y ampliar** | Base del catálogo y filtros |
| `biblioteca/obra/[id]` | **Eliminar** (redirigir a `ver-info`) | Duplicada y sin estilo |
| Lector `leer.tsx` | **Modificar** | Filtrar publicados, unificar tema, progreso robusto, base para narración |
| Escritura (`mis-historias`, capítulos, ChipEditor) | **Conservar y ampliar** | Núcleo del Espacio del escritor |
| `AITextCorrector` (UI) | **Conservar UI, ocultar hasta tener backend** | PD real |
| Perfiles | **Ampliar** | Perfil único lector+escritor |
| `AdminPanelPage` | **Reemplazar** por módulo admin protegido en servidor | P-02/P-04 |
| Landing (Hero, galerías) | **Modificar** | Auditoría visual y consistencia |
| `DomeGallery`, `ChromaGrid`, `StaggeredMenu` | **Evaluar** (conservar solo si pasan rendimiento/accesibilidad) | Adaptación de terceros, pesados (409/617 líneas) |
| Sistema "Kolla v2" (`globals.css` tokens) | **Conservar como base del sistema de diseño** | Ya define claro/oscuro |
| `src/styles/globals.css`, `luxe.json` | **Eliminar** (tras confirmar) | Duplicado |
| `next.config.js` | **Eliminar** y migrar `images` a `remotePatterns` en `next.config.ts` | Duplicado |
| `escritura-colaborativa` | **Eliminar stub** (o reservar como dominio futuro) | Vacío |
| `storiesData.ts` | **Eliminar** | Mock sin uso |
| `/test-signup` | **Eliminar** | P-11 |
| `framer-motion` / `motion` / `gsap` | **Unificar** (propuesta: `motion` + CSS; gsap solo si justificado) | P-16 |
| Cloudinary | **Modificar** (firmar subidas o mover a Supabase Storage — DECISIÓN PENDIENTE) | P-14 |
| Documentos de diseño sueltos | **Consolidar** en `docs/` | P-20 |

---

## 06. Arquitectura conceptual propuesta

**PROPUESTA — monolito modular en Next.js, dominios separados por carpeta y por esquema lógico en la BD.**

```
src/
  app/                     # rutas (delgadas): (publico), (lector), (escritor), (admin), api
  domains/
    identity/              # cuenta, perfil, capacidades, preferencias
    workshop/              # taller: historias, capítulos, proyectos, fichas, cronologías
    publishing/            # publicación, versiones públicas, universos, series, colecciones
    reading/               # catálogo, biblioteca personal, lector, progreso
    discovery/             # búsqueda, recomendaciones
    engagement/            # gamificación (opcional)
    ai/                    # asistente literario (servidor)
    narration/             # TTS, voces, audio (servidor/jobs)
    moderation/            # reportes, acciones, auditoría
  shared/                  # ui, design tokens, utilidades, clientes supabase
```

| Dominio | Responsabilidad | Límites |
|---|---|---|
| identity | Autenticación, perfil único, preferencias (tema, gamificación on/off) | No decide permisos de contenido |
| workshop | Material **privado** del autor | Nunca expuesto al lector sin pasar por *publishing* |
| publishing | Convierte material de trabajo en **versión pública** controlada (snapshot) | Único puente workshop → reading |
| reading | Solo lee contenido publicado; progreso y estantes | No escribe en workshop |
| discovery | Índices/recomendaciones sobre contenido publicado | Lectura únicamente |
| engagement | Insignias/logros/desafíos | Totalmente desactivable |
| ai | Llamadas a modelos, cuotas, registro de uso | Siempre servidor; el autor aprueba cada sugerencia |
| narration | Generación y servicio de audio | Dependiente de decisiones de costo/derechos |
| moderation | Reportes, decisiones, auditoría | Acceso por permisos administrativos |

**Reglas arquitectónicas (PROPUESTA):** (1) autorización en base de datos (RLS) + servidor, nunca solo en cliente; (2) escrituras sensibles vía *server actions*/route handlers o RPC; (3) un único cliente Supabase por contexto (browser/server); (4) trabajos largos (IA, audio) asíncronos con estado visible; (5) cada dominio expone una API interna pequeña (sin acceso cruzado a tablas ajenas).

---

## 07. Modelo de datos conceptual

> **No se generan migraciones SQL.** Las entidades marcadas *(existente)* se infieren del código y **deben contrastarse con la BD real** (tarea K0-03). Todo lo demás es PROPUESTA.

### 07.1 Entidades

| Entidad | Origen | Propósito | Privacidad por defecto |
|---|---|---|---|
| `profiles` | existente | Identidad única; añadir preferencias, `is_active`; **sustituir `role` por capacidades/tabla de permisos** | Pública (campos limitados) |
| `stories` | existente | Obra del autor | Privada hasta publicar |
| `chapters` | existente | Capítulos (texto de trabajo) | Privado |
| `tags`, `story_tags` | existente | Géneros/etiquetas | Públicas; creación moderada |
| `reading_progress` | existente | Progreso por usuario/historia | Privada |
| `vw_library_books` | existente | Catálogo público | Pública |
| `projects` | nueva | Proyecto literario que agrupa historias y recursos | Privada |
| `story_projects` | nueva | Relación historia ↔ proyecto | Privada |
| `characters`, `locations`, `maps`, `timeline_events`, `notes` | nuevas | Recursos creativos | **Privados** |
| `entity_relations` | nueva | Relaciones genéricas (personaje↔personaje, evento↔lugar…) | Privada |
| `collections` + `collection_items` | nueva | Colecciones (del autor y del lector) | Configurable |
| `series`, `series_items` | nueva | Sagas/series ordenadas | Configurable |
| `universes` + vínculos | nueva | Universos compartidos entre historias/autores | Privado hasta publicar |
| `published_snapshots` / `public_resources` | nueva | **Versión pública** de un recurso privado (campos elegidos, sin spoilers) | Pública |
| `shelves`, `shelf_items` | nueva | Biblioteca personal / estanterías | Privada |
| `reader_preferences` | nueva | Tipografía, tema, inmersión, narración, gamificación on/off | Privada |
| `badges`, `user_badges`, `challenges`, `user_challenges` | nueva | Gamificación opcional | Privada/pública elegible |
| `ai_requests`, `ai_usage` | nueva | Registro, cuotas y costos de IA | Privada |
| `audio_assets`, `voice_profiles`, `pronunciations`, `chapter_audio` | nueva | Narración | Según autor |
| `reports`, `moderation_actions`, `audit_log`, `admin_permissions` | nueva | Administración | Solo admin |

### 07.2 Principios de modelado (PROPUESTA)

- **Separar trabajo y publicado:** el lector consulta solo `published_*`/vistas; publicar = crear snapshot versionado (permite "despublicar" y spoilers controlados).
- **Una sola identidad:** `auth.users` ↔ `profiles` 1:1; autorización por tablas de permisos, no por `user_metadata`.
- **Borrado lógico** consistente (`deleted_at`), siguiendo el patrón ya usado por `soft_delete_story_and_chapters`.
- **RLS por defecto en todas las tablas** (denegar-todo, abrir lo mínimo) con pruebas automatizadas (§12).
- **Compatibilidad con Supabase:** UUID, `auth.uid()`, Storage con buckets privados/públicos separados, Edge Functions o route handlers para IA/audio, extensiones a evaluar (`pgvector` para recomendaciones — DECISIÓN PENDIENTE).
- **Compatibilidad hacia atrás:** no alterar tablas existentes sin respaldo ni migración reversible (§11).

---

## 08. Diseño UX/UI

### 08.1 Problemas visuales detectados (HECHO VERIFICADO salvo nota)

1. Tres estrategias de estilo mezcladas (Tailwind, CSS Modules, CSS plano) → riesgo de inconsistencias.
2. Restos de estilos pre-rediseño documentados en el historial (`62a8b4b` "apply Kolla palette to leftover green styles").
3. Tema del lector independiente del tema global.
4. Páginas sin estilo ni layout (`/biblioteca/obra/[id]`, `"Loading..."` en home, `/test-signup`).
5. Navegación con enlace roto (Embajadores); menú con dos implementaciones (`header.tsx` y `StaggeredMenu.jsx` — uso real del segundo: ND).
6. Varios documentos de paleta con contenido discrepante.
7. **HIPÓTESIS (requiere inspección en navegador):** contrastes, tamaños táctiles y rendimiento móvil de `DomeGallery`/`ChromaGrid`.

### 08.2 Propuestas de unificación (PROPUESTA)

- **Sistema de diseño único**: tokens de `globals.css` como fuente de verdad; componentes base en `components/ui`; retirar CSS planos por módulo gradualmente.
- **Navegación**: selector de espacio (Escritor / Lector) visible en la cabecera; ambas experiencias comparten perfil, búsqueda y tema.
- **Animaciones**: una librería, catálogo corto (entrada, hover, transición de página), respetando `prefers-reduced-motion`.
- **Accesibilidad**: objetivo WCAG 2.2 AA; foco visible, contraste verificado en ambos temas, navegación por teclado en menús y lector.
- **Móvil primero**: auditoría de rendimiento (Lighthouse) y carga diferida de efectos pesados.

### 08.3 Flujos de navegación (PROPUESTA)

```
Visitante → Landing → Registro/Login → Selector de espacio
Lector:  Biblioteca personal → Catálogo/Descubrir → Ficha de obra → Lector (progreso, narración) → Estantes
Escritor: Taller (Mis obras) → Proyecto/Historia → Capítulos | Fichas | Cronología | Mapas → Publicar (vista previa de lo público)
Común: Perfil, Preferencias (tema, gamificación, inmersión), Reportar contenido
Admin: Panel (solo permisos) → Usuarios | Moderación | Reportes | Auditoría
```

---

## 09. Backlog maestro

Prioridad provisional: **P0** crítica · **P1** alta · **P2** media · **P3** baja. Complejidad: **S/M/L/XL**. Todas las funcionalidades nuevas son **PROPUESTA**.

### 09.1 Estabilización

| ID | Descripción | Estado | Prior. | Dependencias | Compl. | Riesgos | Criterios de aceptación | Evidencia actual |
|---|---|---|---|---|---|---|---|---|
| EST-09 | **Hotfix de seguridad M1–M4** (revocar EXECUTE anon, columnas de `profiles`, quitar política de borradores, filtrar vista) — ver `docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md` | PD (propuesto, **no aprobado**) | **P0** | K0-08 (respaldo completo), K0-09 (pruebas en sandbox), aprobación | S–M | Regresión en login/lectura; requiere ventana y reversión | Pruebas T1–T16 del plan de remediación pasan antes/después; sin regresión e2e | Ninguna aplicada |
| EST-01 | Esquema y RLS versionados (migración base) | PD | P0 | K0-02 ✔, K0-03 ✔ | M | Esquema ya documentado en `docs/db/` (falta convertirlo en migración reproducible) | Migración base reproduce el esquema en entorno limpio; RLS documentada | Ausente |
| EST-02 | Seguridad de datos: RLS verificada para `profiles`, `stories`, `chapters`, `tags` | PD | P0 | EST-01 | M | Descubrir fugas existentes | Pruebas RLS pasan: un usuario no lee borradores ajenos ni cambia su `role` | Ninguna |
| EST-03 | Cuenta única: retirar `reader/author` de `user_metadata` y consolidar roles | PD | P0 | K1-01, EST-02 | M | Datos existentes con rol | Registro sin selección de rol; permisos fuera de `user_metadata` | `services/auth.ts` |
| EST-04 | Corregir rutas rotas (`/dashboard`, `/community/embajadores`, endpoints inexistentes) | PD | P1 | K1-01 | S | — | Ningún enlace/redirect lleva a 404 (test e2e de enlaces) | §02.2 |
| EST-05 | Consolidar clientes Supabase + middleware de sesión | PD | P1 | EST-03 | M | Regresión de login | Un cliente browser y uno server; middleware refresca sesión; login/logout probados | §02.3 |
| EST-06 | Limpieza: Firebase, `/test-signup`, duplicados, docs, config | PD | P2 | K3-01 | S | Eliminar algo en uso | Build y lint pasan; inventario de eliminaciones aprobado | §03 P-12/17/20 |
| EST-07 | CI + pruebas base (lint, tsc, build, smoke e2e) | PD | P1 | — | M | — | Pipeline verde en cada PR | Ausente |
| EST-08 | Unificar animaciones/tema/CSS del lector | PD | P2 | DIS-02 | M | Cambio visual | Un solo proveedor de tema; sin `framer-motion` huérfana | P-16/19 |

### 09.2 A. Taller creativo

| ID | Descripción | Estado | Prior. | Dependencias | Compl. | Riesgos | Criterios de aceptación | Evidencia |
|---|---|---|---|---|---|---|---|---|
| TAL-01 | Escritura libre y estructurada (editor de capítulos actual como base, sin imponer estructura) | PI | P1 | EST-02 | M | Pérdida de texto al editar | Autosave; historial mínimo; crear historia sin proyecto | `modules/escritura/pages/*` |
| TAL-02 | Proyectos literarios | PD | P1 | EST-01, K2-02 | M | Modelo de datos | Crear proyecto, asociar/desasociar historias; privado por defecto | — |
| TAL-03 | Fichas de personajes | PD | P1 | TAL-02 | M | Alcance | CRUD privado con campos configurables | — |
| TAL-04 | Lugares, escenarios y mapas | PD | P2 | TAL-02 | L | Almacenamiento de imágenes | CRUD + imagen de mapa; privado | — |
| TAL-05 | Cronologías y acontecimientos | PD | P2 | TAL-03 | L | UX compleja | Línea de tiempo editable y vinculada a historias | — |
| TAL-06 | Relaciones entre elementos | PD | P2 | TAL-03, TAL-05 | L | Complejidad de grafo | Relaciones tipadas visibles en ficha | — |
| TAL-07 | Notas y plantillas opcionales | PD | P3 | TAL-02 | S | — | Notas adjuntas; plantillas activables | — |

### 09.3 B. Organización literaria

| ID | Descripción | Estado | Prior. | Dependencias | Compl. | Riesgos | Criterios de aceptación |
|---|---|---|---|---|---|---|---|
| ORG-01 | Colecciones de historias | PD | P2 | EST-02 | M | — | Crear/editar/compartir colecciones |
| ORG-02 | Sagas y series | PD | P2 | ORG-01 | M | Orden y huecos | Orden de lectura consistente en la ficha |
| ORG-03 | Universos compartidos | PD | P3 | ORG-02, ORG-04 | L | Permisos entre autores | Universo con autores invitados |
| ORG-04 | Recursos privados con versión pública y publicación selectiva (anti-spoilers) | PD | P1 | TAL-03 | L | Fugas de información privada | Publicar crea *snapshot*; el lector nunca ve campos privados (test RLS) |

### 09.4 C. Asistente literario con IA (PENDIENTE — no implementado)

| ID | Descripción | Estado | Prior. | Dependencias | Compl. | Riesgos | Criterios de aceptación | Evidencia |
|---|---|---|---|---|---|---|---|---|
| IAE-01 | Corrección ortográfica/gramatical (backend real) | PD (UI existe) | P2 | K1-05, EST-05 | M | Costos, privacidad del texto | Endpoint autenticado con cuota; el autor acepta/rechaza cada cambio | `AITextCorrector.tsx` (sin backend) |
| IAE-02 | Sugerencias de estilo | PD | P3 | IAE-01 | M | Calidad | Sugerencias no destructivas y reversibles | — |
| IAE-03 | Coherencia y contradicciones | PD | P3 | TAL-03, TAL-05, IAE-01 | XL | Coste y falsos positivos | Informe con referencias a fichas/capítulos | — |
| IAE-04 | Consulta contextual de personajes/lugares/cronologías | PD | P3 | IAE-03 | XL | Contexto grande, costo | Respuestas citan solo material del propio autor | — |

### 09.5 D. Experiencia del lector

| ID | Descripción | Estado | Prior. | Dependencias | Compl. | Riesgos | Criterios de aceptación | Evidencia |
|---|---|---|---|---|---|---|---|---|
| LEC-01 | Biblioteca personal (estantes, seguir, guardar) | PD | P1 | EST-02 | M | — | Añadir/quitar obras; persistente | — |
| LEC-02 | Catálogo tradicional con filtros | INV | P1 | — | S | Rendimiento de la vista | Mantener y cubrir con pruebas | `biblioteca.tsx` |
| LEC-03 | Estanterías virtuales con inmersión ligera (desactivable) | PD | P3 | LEC-01, DIS-04 | L | Rendimiento móvil, accesibilidad | Modo alternativo sin efectos; 60 fps en gama media | — |
| LEC-04 | Personalización de lectura (tipografía, ancho, tema) | PI | P2 | DIS-05 | M | — | Preferencias persistentes por usuario | `leer.tsx` (solo tema) |
| LEC-05 | Descubrimiento y recomendaciones | PD | P3 | LEC-01 | L | Cold start | Recomendaciones explicables, desactivables | — |
| LEC-06 | Exploración de universos publicados | PD | P3 | ORG-03 | L | — | Navegar universo → obras | — |
| LEC-07 | Progreso de lectura robusto ("continuar leyendo") | PI | P1 | EST-02 | S | Constraint único no verificado | Progreso sincronizado entre dispositivos | `leer.tsx:84-110` |

### 09.6 E–H

| ID | Descripción | Estado | Prior. | Dependencias | Compl. | Riesgos | Criterios de aceptación |
|---|---|---|---|---|---|---|---|
| GAM-01 | Insignias, logros, desafíos, progresión; interruptor por usuario | PD | P3 | LEC-07 | L | Presión social, datos | Desactivar elimina toda UI de gamificación |
| NAR-01 | Texto a voz por capítulo | PD | P3 | K6-01 | L | Costo, derechos | Audio por capítulo reproducible con controles |
| NAR-02 | Narración interpretativa y voces por personaje | PD | P3 | NAR-01, TAL-03 | XL | Calidad, costo | Autor asigna voz por personaje y valida |
| NAR-03 | Sincronización texto–audio | PD | P3 | NAR-01 | L | Precisión | Resaltado sincronizado ±300 ms |
| NAR-04 | Configuración de pronunciaciones por el autor | PD | P3 | NAR-01 | M | — | Diccionario aplicado en regeneración |
| NAR-05 | Evaluación de costos, derechos y permisos | PD | P1 (previo) | — | S | Bloqueo legal | Informe aprobado antes de NAR-01 |
| DIS-01 | Auditoría visual de landing | PD | P1 | K0-05 | S | — | Informe con capturas y lista de inconsistencias |
| DIS-02 | Sistema de diseño unificado | PD | P1 | DIS-01 | L | Alcance | Tokens + componentes base documentados; páginas migradas por lotes |
| DIS-03 | Navegación coherente (selector de espacio) | PD | P1 | K1-01 | M | — | Navegación aprobada en prototipo |
| DIS-04 | Animaciones consistentes | PD | P2 | DIS-02 | M | Rendimiento | Catálogo único; `prefers-reduced-motion` respetado |
| DIS-05 | Modo oscuro/claro unificado | PI | P2 | DIS-02 | S | — | Un solo proveedor; lector incluido |
| DIS-06 | Accesibilidad y rendimiento móvil | PD | P1 | DIS-02 | M | — | WCAG 2.2 AA en flujos clave; Lighthouse móvil ≥ objetivo acordado |
| ADM-01 | Gestión de usuarios (protegida en servidor) | PI | P1 | EST-02 | M | Escalada | Solo admins; acciones auditadas | `AdminPanelPage.tsx` (insegura/huérfana) |
| ADM-02 | Moderación de historias y recursos públicos | PD | P2 | ADM-01, ORG-04 | L | — | Despublicar/ocultar con motivo |
| ADM-03 | Reportes (usuarios → admins) | PD | P2 | ADM-02 | M | Abuso | Flujo reportar → revisar → resolver |
| ADM-04 | Permisos administrativos granulares | PD | P2 | ADM-01 | M | — | Roles admin/moderador separados |
| ADM-05 | Auditoría de acciones | PD | P2 | ADM-01 | M | Volumen | Log inmutable consultable |

**Total backlog: 8 (estabilización) + 38 funcionalidades = 46 ítems.**

---

## 10. Roadmap por fases

El orden propuesto **se mantiene** respecto al encargo, con un ajuste justificado por la auditoría: *la base de datos y la seguridad (P-01/P-02) pasan a ser requisito de salida de la Fase 0 y entrada de la Fase 3*, porque no se puede estabilizar ni diseñar RLS sin conocer el esquema real.

| Fase | Objetivo | Entregables | Criterio de salida |
|---|---|---|---|
| **0 Auditoría y diagnóstico** | Cerrar incógnitas (BD, build, visual) | Línea base de build/lint/tsc; volcado de esquema/RLS (solo lectura); informe visual y de rendimiento | Todas las "ND" críticas resueltas |
| **1 Definición funcional** | Decidir qué se construye | Decisiones D-01…D-12 resueltas; alcance MVP 2.0; matriz de permisos | Decisiones aprobadas en §14 |
| **2 Arquitectura y diseño** | Diseñar antes de implementar | Modelo de datos detallado; diseño RLS; sistema de diseño; flujos; estrategia de migraciones y CI | Documentos aprobados |
| **3 Estabilización** | Dejar sano lo existente | Migración base; RLS verificada; cuenta única; rutas rotas; limpieza; middleware; CI; pruebas de humo | Pipeline verde; 0 enlaces rotos; pruebas RLS pasan |
| **4 Fundamentales** | Taller + organización + biblioteca personal + admin mínimo | TAL-01…06, ORG-01/02/04, LEC-01/04/07, ADM-01…05, DIS-* | MVP 2.0 usable de punta a punta |
| **5 Experiencias avanzadas e IA** | Capas opcionales | IAE-01…04, LEC-03/05/06, GAM-01, ORG-03 | Cada capa desactivable; presupuesto de IA controlado |
| **6 Narración y optimización** | Audio y rendimiento | NAR-01…05, optimización | Narración por capítulo; costos monitoreados |

---

## 11. Plan de implementación incremental

Cada entrega es **pequeña, comprobable y reversible** (rama propia, PR único, *feature flag* cuando proceda, migraciones con `down`).

| Entrega | Contenido | Reversión | Evidencia |
|---|---|---|---|
| E-00 | Línea base: ejecutar `build/lint/tsc` y registrar resultados | N/A (solo lectura) | Salida adjunta en §17 |
| E-01 | Volcado de esquema/RLS a `docs/` (solo lectura) y plan de migración base | N/A | Archivos en `docs/db/` |
| E-02 | CI mínima (lint + tsc + build) | Revertir workflow | Pipeline verde |
| E-03 | Eliminar `/test-signup` y enlaces rotos (`embajadores`) | `git revert` | Test de enlaces |
| E-04 | Corregir redirección post-login (`/dashboard`) tras decisión D-01 | `git revert` | Test e2e login |
| E-05 | Migración base en repo (sin cambiar datos) | No aplicar / `down` | Entorno limpio reproducible |
| E-06 | Pruebas RLS + correcciones de políticas | Migración `down` | Pruebas verdes |
| E-07 | Consolidar clientes Supabase + middleware (detrás de *flag*) | Desactivar flag | Pruebas de sesión |
| E-08 | Retirar Firebase y configuraciones duplicadas | `git revert` | Build verde |
| E-09 | Cuenta única (migración de roles con respaldo previo) | Restaurar respaldo | Pruebas de permisos |
| E-10+ | Funcionalidades de Fase 4 de una en una (proyectos → fichas → …) | Flag + migración `down` | Criterios de §09 |

Regla: **no se inicia una entrega sin la anterior cerrada** (§19).

---

## 12. Estrategia de pruebas

| Tipo | Herramienta (PROPUESTA) | Alcance mínimo |
|---|---|---|
| Estática | `eslint`, `tsc --noEmit` | Todo el repo; en CI |
| Unitarias | Vitest + Testing Library | Utilidades (`filters.ts`, `helpers.ts`, `tagsHelpers.js`), hooks, componentes de formulario |
| Integración | Vitest + Supabase local (CLI) | Servicios de dominio contra BD efímera |
| **Seguridad / RLS** | Pruebas SQL (pgTAP) o scripts con 2–3 usuarios de prueba | Lectura de borradores ajenos, cambio de `role`, escritura en `tags`, acceso a recursos privados, publicar/despublicar |
| E2E / regresión | Playwright | Registro, login (email), crear historia→capítulo→publicar→leer→progreso; enlaces sin 404 |
| Accesibilidad | axe + revisión manual de teclado/lector de pantalla | Landing, login, biblioteca, lector, taller |
| Responsive | Playwright en 3 viewports | 360, 768, 1280 px |
| Rendimiento | Lighthouse CI + presupuesto de peso | LCP/CLS/INP en landing y lector; `DomeGallery` |
| IA (futuro) | Evaluación con casos fijos + límites de costo | Calidad, latencia, cuota |
| Datos | Prueba de restauración de respaldo | Antes de cada migración destructiva |

Todo resultado de prueba debe **registrarse con evidencia** en §17. **Hoy no existe ninguna prueba** (HECHO).

---

## 13. Riesgos y mitigaciones

| ID | Riesgo | Prob. | Impacto | Mitigación (PROPUESTA) |
|---|---|---|---|---|
| R-01 | **Pérdida de datos**: BD sin migraciones y con respaldo solo **parcial** (JSON); el proyecto ya está activo pero puede volver a pausarse por inactividad. Hay datos reales de usuarios | Media | **Crítico** | **Respaldo completo de PostgreSQL (K0-08)** antes de cualquier migración; versionar esquema; evitar pausas |
| R-02 | **Fuga de privacidad** (borradores, fichas privadas, texto enviado a IA) | Media | **Crítico** | RLS denegar-por-defecto, snapshots públicos, pruebas RLS, consentimiento IA |
| R-03 | **Escalada de privilegios** (`profiles.role` editable) | Por verificar | **Crítico** | Mover permisos a tabla protegida; verificar en servidor |
| R-04 | Costos de IA descontrolados | Media | Alto | Cuotas por usuario, límites, registro de uso, modelos económicos por defecto |
| R-05 | Costos y almacenamiento de audio | Alta | Alto | Generar bajo demanda, caché, tope por obra, evaluación previa (NAR-05) |
| R-06 | Derechos/permisos (voces, textos de terceros, clonación de voz) | Media | Alto | Revisión legal; términos para autores; sin clonación sin consentimiento |
| R-07 | Complejidad técnica (grafo de relaciones, sincronización audio) | Alta | Medio | Entregas pequeñas; MVP sin grafo visual |
| R-08 | Deuda acumulada y ausencia de pruebas | Alta | Alto | Fase 3 antes de nuevas funciones; CI obligatorio |
| R-09 | Sobreingeniería / alcance creciente | Alta | Medio | Backlog priorizado; decisiones registradas; sin microservicios |
| R-10 | Rendimiento móvil por efectos inmersivos | Media | Medio | Modo ligero por defecto; presupuestos Lighthouse |
| R-11 | Dependencia de proveedores (Cloudinary, IA, TTS) | Media | Medio | Capas de abstracción pequeñas; exportación de datos |
| R-12 | Regresión en login por consolidar clientes | Media | Alto | Flag, e2e de auth, despliegue gradual |
| R-13 | **Plan Free sin copias automáticas confirmadas**: el dump de K0-08 sería la única copia completa; el dump contendrá hashes de contraseña y correos reales; pausa por inactividad | Alta | **Crítico** | Repetir el respaldo antes de cada migración; guardar cifrado fuera del repo y en 2.º medio; valorar plan Pro o respaldos periódicos; mantener actividad del proyecto |

---

## 14. Registro de decisiones

> Todas las decisiones nuevas están en estado **PROPUESTA** (ninguna aprobada).

| ID | Asunto | Alternativas | Estado | Justificación | Consecuencias |
|---|---|---|---|---|---|
| D-01 | Modelo de cuenta única y permisos | (a) capacidades derivadas + tabla de permisos admin; (b) mantener `role` en `profiles` | PROPUESTA (a) | Cumple "sin roles exclusivos"; evita `user_metadata` | Migración de datos de rol; cambia registro |
| D-02 | Proveedor de Auth | Supabase Auth (actual) / Firebase Auth | PROPUESTA Supabase | Firebase no se usa; una sola fuente | Retirar `firebase` |
| D-03 | Gestión de esquema | Supabase CLI + migraciones en repo / cambios manuales | PROPUESTA CLI | Reproducibilidad | Requiere acceso a BD |
| D-04 | Modelo trabajo vs público | Snapshots publicados / flags de visibilidad por campo | PROPUESTA snapshots | Evita fugas y spoilers | Más tablas |
| D-05 | Almacenamiento de imágenes | Cloudinary firmado / Supabase Storage | PROPUESTA evaluar | Hoy subida sin firmar | Migrar URLs existentes |
| D-06 | Cliente Supabase | Un par browser/server con `@supabase/ssr` | PROPUESTA | Elimina 4 clientes | Refactor auth |
| D-07 | Librería de animación | `motion` + CSS / `framer-motion` / `gsap` | PROPUESTA `motion`+CSS | Reducir peso | Reescribir 8 archivos |
| D-08 | Estrategia CSS | Tailwind + tokens; retirar CSS planos | PROPUESTA | Consistencia | Migración gradual |
| D-09 | IA: proveedor y ubicación | API de modelo vía servidor / Edge Function | PROPUESTA servidor | Clave nunca en cliente | Costos y cuotas |
| D-10 | Narración: proveedor TTS | Servicio TTS comercial / modelo propio | PROPUESTA diferir | Costos/derechos sin evaluar | Fase 6 |
| D-11 | Framework de pruebas | Vitest + Playwright | PROPUESTA | Estándar del ecosistema | Nuevas dependencias (requiere aprobación) |
| D-12 | Eliminar `/test-signup`, `obra/[id]`, stubs | Eliminar / conservar | PROPUESTA eliminar | Ver P-11/P-20 | Revisar enlaces |
| D-13 | Destino post-login | `/biblioteca` / selector de espacio | PROPUESTA selector | Cuenta única | Cambia `callback` |
| D-14 | Mantener todo dentro de Kolla | Monolito modular | PROPUESTA | Restricción del encargo | — |
| D-15 | Orden de corrección de seguridad | (a) hotfix M1–M4 independientes y reversibles antes de refactorizar; (b) esperar a la reescritura global de RLS | PROPUESTA (a) | Minimiza exposición de borradores y de escrituras anónimas; M1–M4 son pequeñas y reversibles; M5–M9 después (ver plan de remediación §4) | Exige respaldo completo, pruebas en sandbox y aprobación por migración |
| D-16 | Autorización dentro de funciones `SECURITY DEFINER` | (a) validación explícita + `search_path` fijo + EXECUTE solo a `authenticated`; (b) convertir a `SECURITY INVOKER` y delegar en RLS | PROPUESTA (a) a corto plazo, (b) a evaluar | (a) mantiene la semántica actual; (b) deja una única fuente de verdad | Cambiar a (b) altera quién puede borrar (depende de S-01) |
| D-17 | Estados de historia públicos | solo `published` / `published` + `active` | DECISIÓN PENDIENTE | Hoy `stories` permite ambos; la app solo muestra `published` | Afecta políticas de `chapters`/`stories` y la vista |
| D-18 | Congelación de funcionalidades nuevas hasta cerrar riesgos críticos | congelar / continuar en paralelo | PROPUESTA congelar | Evita construir sobre una base con RLS defectuosa | Retrasa Fases 4–6 |

---

## 15. Preguntas pendientes

Necesitan respuesta **antes de programar** las tareas indicadas.

1. ~~¿Autorizas reactivar el proyecto Supabase "Kolla" (hoy INACTIVO)...?~~ **RESPONDIDA 2026-11-18: sí; proyecto reactivado.** Hay datos reales (ver ESTADO ACTUAL).
   - **Nuevas preguntas derivadas (DECISIÓN PENDIENTE):** (a) ¿Autorizas el hotfix M1–M4 del plan de remediación, y en qué ventana? (b) ¿Quién puede hacer el respaldo completo (Dashboard/`pg_dump`)? (c) ¿Autorizas pruebas **de solo lectura con conteos** como `anon` en producción, o solo en un entorno aislado? (d) ¿El estado `active` de una historia debe ser público como `published`? (e) ¿Se avisa a las personas usuarias si se confirma exposición de borradores?
2. ¿Existe un respaldo o copia local del esquema que no esté en este repositorio?
3. ¿El proyecto Supabase de `.env.local` y el del código (`services/auth.ts`) son el mismo? *(HIPÓTESIS: sí — el ID hardcodeado coincide con "Kolla")*
4. ¿Cuál es el estado del despliegue en Vercel (producción activa, dominio)? ¿Hay usuarios reales?
5. **Cuenta única (D-01):** ¿se elimina el selector lector/escritor del registro? ¿Qué hacer con usuarios ya registrados con `role`?
6. ¿El rol `editor` del panel admin tiene un significado real o se descarta?
7. ¿Se mantiene Cloudinary o se migra a Supabase Storage (D-05)?
8. ¿Mercado y privacidad: ¿se aceptará enviar texto de autores a un proveedor de IA? ¿Con qué consentimiento y qué presupuesto mensual?
9. ¿Presupuesto y proveedor preferido para TTS; ¿se contempla voz de terceros/clonación?
10. ¿Qué es el MVP de Kolla 2.0 (qué funcionalidades de §09 entran primero)?
11. ¿Se aprueba añadir dependencias de pruebas/CI (Vitest, Playwright)?
12. ¿La comunidad (autores, eventos, premios, embajadores) es contenido editorial estático o debe volverse dinámico?
13. ¿Se debe soportar contenido para adultos ("Spicy" aparece como tag de ejemplo en `data/books.ts`)? ¿Políticas de moderación?
14. ¿Objetivos de rendimiento/accesibilidad (puntajes Lighthouse, nivel WCAG)?
15. ¿Quiénes son las personas administradoras y cómo se designan?

---

## 16. Checklist de ejecución

Formato por tarea. Los IDs `K{fase}-{nn}` son referenciados en el backlog. Todas están **sin iniciar** (`[ ]`). Nada se ejecuta sin seguir el §19.

### FASE 0 — Auditoría y diagnóstico

- [ ] K0-01 — Línea base técnica (`npm run lint`, `npx tsc --noEmit`, `npm run build`)
  - Dependencias: ninguna.
  - Archivos o módulos afectados: ninguno (solo ejecución; `.next/` se regenera).
  - Resultado esperado: informe de errores/avisos actuales.
  - Criterio de finalización: salidas registradas en §17.
  - Validación requerida: copia de la salida y versión de Node.
- [x] K0-02 — Reactivar proyecto Supabase "Kolla" y respaldarlo *(COMPLETADA CON LIMITACIONES, 2026-11-18)*
  - Dependencias: respuesta a §15-1 (respondida: sí).
  - Archivos o módulos afectados: ninguno del repo; entorno remoto.
  - Resultado esperado: proyecto activo y respaldo descargado fuera del repo.
  - Criterio de finalización: respaldo verificado (se puede listar su contenido).
  - Validación requerida: tamaño/fecha del respaldo registrados.
  - **Evidencia:** proyecto `ACTIVE_HEALTHY`; `D:\VEXORA\FOREGE\backups\kolla-supabase-2026-11-18\data.json` (SHA-256 `21ea42d0…0560`, 39.658 B), conteos y 19.325 caracteres de capítulos coinciden con la BD.
  - **Limitación:** respaldo **parcial** (7 tablas, sin `auth.users`/esquema/RLS/funciones). El respaldo completo queda en **K0-08**.
- [x] K0-03 — Extraer esquema, vistas, funciones, índices, RLS y buckets (solo lectura) a `docs/db/` *(COMPLETADA CON LIMITACIONES REGISTRADAS, 2026-11-18)*
  - Dependencias: K0-02.
  - Archivos o módulos afectados: `docs/db/*` (nuevos), `docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md` (nuevo).
  - Resultado esperado: contraste entre §02.4 y la BD real.
  - Criterio de finalización: cada entidad inferida pasa a IV o se marca obsoleta.
  - Validación requerida: revisión de asesores de seguridad de Supabase (security/performance advisors).
  - **Evidencia:** `docs/db/README.md` (matriz verificado/no verificado) y 01–05; asesores de seguridad y rendimiento ejecutados; 51 políticas inventariadas; grants/EXECUTE verificados; S-01…S-15 analizados.
  - **Limitaciones (incógnitas registradas, §02.9):** Auth/PostgREST/Edge Functions sin verificar (K0-07); sin respaldo completo (K0-08); vulnerabilidades **no reproducidas** (K0-09). La condición "sin incógnitas críticas **sin registrar**" se cumple; no significa que no existan incógnitas.
- [ ] K0-07 — Verificar configuración de Auth y PostgREST, Edge Functions y logs de API (Dashboard)
  - Dependencias: acceso del usuario al Dashboard.
  - Archivos o módulos afectados: ninguno (documentación en `docs/db/`).
  - Resultado esperado: proveedores, redirect URLs, confirmación de email, schemas expuestos, funciones y evidencia de uso indebido pasado.
  - Criterio de finalización: sección añadida a `docs/db/README.md`.
  - Validación requerida: capturas/exportes sin secretos.
- [ ] K0-08 — Respaldo COMPLETO de PostgreSQL (incluye `auth`) y prueba de restauración **[EN CURSO — procedimiento preparado el 2026-11-18; BLOQUEADA por acción del propietario]**
  - Dependencias: acceso del usuario (contraseña de la base). ~~Autorización para descargar el zip oficial de PostgreSQL 17.12~~ **(concedida y ejecutada el 2026-11-18)**. *Plan Free: el Dashboard no ofrece copias (confirmado por el propietario).*
  - Archivos o módulos afectados: ninguno del repo de la app; añadidos `docs/db/backup/` (procedimiento + `backup-kolla.ps1`, `verify-restore.ps1`, `fingerprint.sql`); archivo de respaldo fuera del repo.
  - Resultado esperado: dump completo verificable.
  - Criterio de finalización: restauración probada en un entorno aislado (criterios en `docs/db/backup/K0-08_RESPALDO_COMPLETO.md` §5.2).
  - Validación requerida: hash, tamaño y lista de objetos restaurados; huellas de producción = huellas de la restauración.
  - **Hecho hasta ahora:** análisis de qué cubre/no cubre el JSON (falta el esquema `auth` y el DDL ejecutable); opciones evaluadas; **búsqueda de herramientas en el equipo (ninguna)**; **alternativa oficial sin instalador identificada y su tamaño verificado por cabecera HTTP (386.263.884 B)**; **conectividad comprobada** (directa = solo IPv6, inviable; pooler IPv4 :5432 alcanzable); **privilegios de `postgres` verificados para volcar `auth`, `public` y `storage`**; scripts v2 con sintaxis verificada (**no ejecutados**); huellas de producción calculadas (solo lectura).
  - **Hecho en esta etapa (2026-11-18, comprobado):** descarga del zip oficial (origen: enlace "Binaries from installer, Version 17.12, Windows x86-64" de la página de EDB enlazada desde postgresql.org → `get.enterprisedb.com`, TLS válido); **SHA-256 = `a2cd8a774389347b70be7748ac4a37ef43cb6ee539c5fc3e85ae264b15e4a04c`, idéntico al publicado por EDB** (MD5 también coincide); tamaño 386.263.884 B; contenido inspeccionado antes de extraer (22.221 entradas, raíz única `pgsql/`, 0 rutas sospechosas, 961 MB descomprimido de los cuales 779 MB son pgAdmin); extracción parcial a `D:\tools\postgresql-17.12\` (bin, lib, share, licencias: 1.574 archivos, 136,7 MB); firmas Authenticode `Valid` (EnterpriseDB Corporation) en pg_dump, pg_restore, psql, pg_dumpall, initdb, pg_ctl y postgres; `--version` = 17.12 con código de salida 0 en pg_dump, pg_restore, psql, initdb, pg_ctl y postgres; `share\postgres.bki` presente; 0 servicios de PostgreSQL; `D:\tools` ausente del PATH. Rutas de los scripts actualizadas a `D:\tools\postgresql-17.12\bin` (sintaxis 0 errores).
  - **Matices:** el SHA-256 lo publica EDB en el mismo origen que el archivo, así que acredita integridad de la descarga; la **procedencia** la respalda la firma digital válida de los ejecutables. El zip original (`D:\tools\postgresql-17.12-1-windows-x64-binaries.zip`) se conserva; **no se extrajo pgAdmin ni `doc`/`include`** (se pueden extraer después si hicieran falta).
  - **Falta:** (1) `backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly` (el propietario; pide host del pooler, usuario y contraseña ocultos); (2) respaldo real; (3) `verify-restore.ps1 -TempServer` o, como mínimo, `pg_restore --list`; (4) registrar huellas y hashes.
  - **Incógnitas que solo se resuelven ejecutando:** inicio de sesión en el pooler (no probado; no se sabe si el proyecto está en `aws-0` o `aws-1`); que `pg_dump` complete `auth` sin errores de permisos; que el servidor temporal arranque en este PC (no se ha iniciado ni `initdb` ni `postgres`).
  - **Error y corrección (2026-11-18, v0.6):** al ejecutar `-ConnectOnly` el propietario obtuvo `se ignoró argumento extra «postgres»` y `no se pudo traducir el nombre «--port»`. **Causa (reproducida localmente):** host y usuario llegaron vacíos y PowerShell 5.1 elimina los argumentos vacíos al llamar a un `.exe`, desplazando `--host/--port/--username`. **Corrección:** nuevo `docs/db/backup/kolla-pg-helpers.ps1` (argumentos `--opcion=valor`, validación de vacíos, `Invoke-Pg` sin excepciones por stderr, logs UTF-8); `backup-kolla.ps1` y `verify-restore.ps1` los usan; exigen ventana interactiva y contraseña no vacía; muestran un resumen no secreto antes de conectar; parámetros opcionales `-DbHost`/`-DbUser`. Se corrigieron además 3 defectos latentes (excepción por stderr con `*>`, UTF-16 con `>`, códigos de salida).
  - **Pruebas locales (sin Supabase):** reproducción exacta del error; 22/22 comprobaciones de validación/argumentos; `psql`/`pg_dump`/`pg_restore` 17.12 aceptan todas las opciones (solo fallan por conexión/archivo inexistente); guardas de los scripts completos OK; contraseña de mentira **ausente** de salidas, logs, mensajes, transcripción, historial, archivos y de la línea de comandos de un `psql` en ejecución; `PGPASSWORD` siempre eliminada. **No probado:** inicio de sesión real, mensajes de error reales de Supabase, `Read-Host` interactivo, servidor temporal.
- [ ] K0-09 — Reproducción controlada de S-01/S-02/S-03/S-11/S-12 en entorno aislado con datos sintéticos
  - Dependencias: K0-08 (o reconstrucción desde `docs/db/`), D-11 resuelta o uso de SQL puro.
  - Archivos o módulos afectados: ninguno de producción.
  - Resultado esperado: cada riesgo pasa de "análisis estático" a "reproducido / no reproducible".
  - Criterio de finalización: matriz T1–T20 del plan de remediación ejecutada "antes".
  - Validación requerida: salidas registradas en §17.
- [ ] K0-04 — Inventario de Cloudinary y Auth (preset, redirect URLs, proveedor Google)
  - Dependencias: acceso a paneles (usuario).
  - Archivos o módulos afectados: ninguno.
  - Resultado esperado: configuración documentada.
  - Criterio de finalización: lista de ajustes en `docs/`.
  - Validación requerida: capturas o exportes sin secretos.
- [ ] K0-05 — Auditoría visual de landing y flujos clave (capturas claro/oscuro, 360/768/1280)
  - Dependencias: K0-01.
  - Archivos o módulos afectados: ninguno (informe).
  - Resultado esperado: lista priorizada de inconsistencias (DIS-01).
  - Criterio de finalización: informe aprobado.
  - Validación requerida: capturas adjuntas.
- [ ] K0-06 — Línea base de accesibilidad y rendimiento (axe + Lighthouse)
  - Dependencias: K0-01.
  - Archivos o módulos afectados: ninguno.
  - Resultado esperado: puntajes iniciales.
  - Criterio de finalización: tabla en §17.
  - Validación requerida: informes guardados.

### FASE 1 — Definición funcional

- [ ] K1-01 — Decidir cuenta única y matriz de capacidades (D-01, D-13)
  - Dependencias: K0-03.
  - Archivos o módulos afectados: este documento (§14).
  - Resultado esperado: decisión aprobada.
  - Criterio de finalización: estado cambia de PROPUESTA a APROBADA con fecha.
  - Validación requerida: confirmación humana.
- [ ] K1-02 — Definir MVP de Kolla 2.0 y priorización final del backlog
  - Dependencias: §15-10.
  - Archivos o módulos afectados: §09.
  - Resultado esperado: backlog con prioridades aprobadas.
  - Criterio de finalización: MVP listado.
  - Validación requerida: aprobación humana.
- [ ] K1-03 — Resolver D-02, D-05 (Auth y almacenamiento de imágenes)
  - Dependencias: K0-04.
  - Archivos o módulos afectados: §14.
  - Resultado esperado: decisiones aprobadas.
  - Criterio de finalización: estado actualizado.
  - Validación requerida: aprobación humana.
- [ ] K1-04 — Política de privacidad y publicación (qué es público, spoilers, moderación, contenido adulto)
  - Dependencias: §15-13.
  - Archivos o módulos afectados: §07, `privacidad`/`terminos` (más adelante).
  - Resultado esperado: reglas escritas.
  - Criterio de finalización: documento aprobado.
  - Validación requerida: revisión humana (legal si aplica).
- [ ] K1-05 — Investigación IA: proveedores, costos, privacidad (sin implementar)
  - Dependencias: ninguna.
  - Archivos o módulos afectados: `docs/`.
  - Resultado esperado: comparativa y presupuesto estimado.
  - Criterio de finalización: informe aprobado.
  - Validación requerida: cifras con fuente y fecha.
- [ ] K1-06 — Evaluación de derechos y costos de narración (NAR-05)
  - Dependencias: K1-05.
  - Archivos o módulos afectados: `docs/`.
  - Resultado esperado: informe go/no-go.
  - Criterio de finalización: decisión D-10 actualizada.
  - Validación requerida: aprobación humana.

### FASE 2 — Arquitectura y diseño

- [ ] K2-01 — Registro formal de arquitectura (dominios, límites, convenciones de carpeta)
  - Dependencias: K1-02.
  - Archivos o módulos afectados: `docs/architecture.md` (nuevo).
  - Resultado esperado: guía de arquitectura aprobada.
  - Criterio de finalización: aprobación.
  - Validación requerida: revisión humana.
- [ ] K2-02 — Modelo de datos detallado y diseño de RLS (sin ejecutar)
  - Dependencias: K0-03, K1-01, K1-04.
  - Archivos o módulos afectados: `docs/db/design.md`.
  - Resultado esperado: diagrama y matriz tabla × rol × operación.
  - Criterio de finalización: matriz aprobada.
  - Validación requerida: revisión de seguridad.
- [ ] K2-03 — Sistema de diseño (tokens, componentes base, catálogo de animación)
  - Dependencias: K0-05.
  - Archivos o módulos afectados: `docs/design-system.md`.
  - Resultado esperado: especificación aprobada.
  - Criterio de finalización: aprobación.
  - Validación requerida: revisión visual.
- [ ] K2-04 — Mapa de navegación y flujos (selector de espacio)
  - Dependencias: K1-01.
  - Archivos o módulos afectados: `docs/ux-flows.md`.
  - Resultado esperado: flujos validados.
  - Criterio de finalización: aprobación.
  - Validación requerida: revisión humana.
- [ ] K2-05 — Estrategia de migraciones, entornos (local/preview/prod) y respaldos
  - Dependencias: K0-02, D-03.
  - Archivos o módulos afectados: `docs/db/migrations.md`.
  - Resultado esperado: procedimiento documentado.
  - Criterio de finalización: aprobación.
  - Validación requerida: ensayo en entorno local.
- [ ] K2-06 — Diseño de pipeline de CI y de pruebas (D-11)
  - Dependencias: §15-11.
  - Archivos o módulos afectados: `docs/testing.md`.
  - Resultado esperado: plan aprobado.
  - Criterio de finalización: aprobación.
  - Validación requerida: revisión humana.

### FASE 3 — Estabilización del sistema actual

- [ ] K3-01 — Crear punto de recuperación (tag git + respaldo BD vigente)
  - Dependencias: K0-02.
  - Archivos o módulos afectados: repositorio (tag), BD remota (respaldo).
  - Resultado esperado: punto de retorno identificado.
  - Criterio de finalización: tag y respaldo anotados en §17.
  - Validación requerida: restauración de prueba o verificación de integridad.
- [ ] K3-02 — Migración base en el repositorio (`supabase/migrations`) sin alterar datos
  - Dependencias: K0-03, K2-05.
  - Archivos o módulos afectados: `supabase/` (nuevo).
  - Resultado esperado: entorno limpio reproducible.
  - Criterio de finalización: BD local recreada igual al esquema real.
  - Validación requerida: diff de esquema vacío.
- [ ] K3-03 — Pruebas y correcciones de RLS (P-02, P-03, P-21)
  - Dependencias: K3-02, K2-02.
  - Archivos o módulos afectados: migraciones, pruebas de BD.
  - Resultado esperado: matriz de permisos cumplida.
  - Criterio de finalización: todas las pruebas RLS pasan.
  - Validación requerida: salida de pruebas adjunta.
- [ ] K3-04 — CI mínima (lint + tsc + build)
  - Dependencias: K0-01, K2-06.
  - Archivos o módulos afectados: `.github/workflows/*` (nuevo).
  - Resultado esperado: pipeline verde.
  - Criterio de finalización: ejecución exitosa en PR.
  - Validación requerida: enlace a la ejecución.
- [ ] K3-05 — Pruebas de humo e2e (login, crear historia, leer, enlaces)
  - Dependencias: K3-04.
  - Archivos o módulos afectados: `tests/e2e/*` (nuevo).
  - Resultado esperado: red de seguridad de regresión.
  - Criterio de finalización: suite verde en CI.
  - Validación requerida: reporte.
- [ ] K3-06 — Eliminar `/test-signup` y archivos muertos aprobados (P-11, P-20)
  - Dependencias: K3-01, D-12.
  - Archivos o módulos afectados: `src/app/test-signup`, `modules/escritura-colaborativa`, `storiesData.ts`, `app/biblioteca/obra/[id]`.
  - Resultado esperado: repo más limpio.
  - Criterio de finalización: build y e2e verdes; redirección de `obra/[id]` a `ver-info`.
  - Validación requerida: búsqueda de referencias sin resultados.
- [ ] K3-07 — Corregir rutas rotas (`/dashboard`, `/community/embajadores`, endpoint `toggle`)
  - Dependencias: K1-01, K3-05.
  - Archivos o módulos afectados: `auth/callback/route.ts`, `RegisterForm.tsx`, `header/data.ts`, `escritura/pages/capitulos.tsx`.
  - Resultado esperado: ningún 404 en navegación.
  - Criterio de finalización: test de enlaces verde.
  - Validación requerida: e2e.
- [ ] K3-08 — Ocultar corrector IA hasta que exista backend (P-08)
  - Dependencias: K3-05.
  - Archivos o módulos afectados: `CreaCapitulos.tsx`, `editarCapitulo.tsx`.
  - Resultado esperado: sin herramienta que falle.
  - Criterio de finalización: no hay llamadas a `/api/ai/correct`.
  - Validación requerida: revisión de red del navegador.
- [ ] K3-09 — Consolidar clientes Supabase + middleware de sesión/guardas (D-06)
  - Dependencias: K3-05, K1-01.
  - Archivos o módulos afectados: `lib/supabase*.ts`, `services/auth.ts`, `AuthContext.tsx`, `middleware.ts` (nuevo), `obra/[id]`.
  - Resultado esperado: un cliente por contexto; rutas privadas protegidas.
  - Criterio de finalización: e2e de login/logout y acceso denegado sin sesión.
  - Validación requerida: pruebas + revisión manual de cookies/sesión.
- [ ] K3-10 — Cuenta única: retirar `role` de `user_metadata` y unificar permisos (D-01)
  - Dependencias: K3-03, K3-09, K1-01.
  - Archivos o módulos afectados: `services/auth.ts`, `RegisterForm.tsx`, `LoginForm.tsx`, `profiles`, panel admin.
  - Resultado esperado: registro sin rol; permisos admin en tabla protegida.
  - Criterio de finalización: pruebas de permisos verdes; migración reversible.
  - Validación requerida: respaldo previo + prueba de rollback.
- [ ] K3-11 — Retirar Firebase y hardcodes (URL Supabase, config) (P-12)
  - Dependencias: K3-09.
  - Archivos o módulos afectados: `lib/firebase.ts`, `package.json`, `services/auth.ts`.
  - Resultado esperado: sin dependencia ni configuración residual.
  - Criterio de finalización: build verde; sin referencias.
  - Validación requerida: búsqueda en repo + `npm ls`.
- [ ] K3-12 — Consolidar configuración (`next.config`, `globals.css`, `luxe.json`, `images.remotePatterns`) (P-17)
  - Dependencias: K3-05.
  - Archivos o módulos afectados: `next.config.*`, `src/styles/globals.css`, `luxe.json`.
  - Resultado esperado: una sola configuración.
  - Criterio de finalización: imágenes de Cloudinary cargan; build verde.
  - Validación requerida: e2e visual.
- [ ] K3-13 — Declarar o eliminar `framer-motion`; unificar animación (D-07)
  - Dependencias: K3-05.
  - Archivos o módulos afectados: 8 archivos listados en P-16, `package.json`.
  - Resultado esperado: dependencias coherentes.
  - Criterio de finalización: sin imports de paquetes no declarados.
  - Validación requerida: lint/build.
- [ ] K3-14 — Endurecer subida de imágenes (P-14, D-05)
  - Dependencias: K1-03.
  - Archivos o módulos afectados: `lib/cloudinaryClient.ts`, portadas en `capitulos.tsx`.
  - Resultado esperado: sin logs; subida controlada/limitada.
  - Criterio de finalización: subida válida funciona; abuso limitado.
  - Validación requerida: pruebas manuales + revisión de cuota.
- [ ] K3-15 — Lector: filtrar publicados y unificar tema (P-03, P-19)
  - Dependencias: K3-03, K2-03.
  - Archivos o módulos afectados: `modules/biblioteca/pages/leer.tsx`, `lib/theme-provider.tsx`.
  - Resultado esperado: solo capítulos publicados; tema global único.
  - Criterio de finalización: prueba con borrador no visible; tema coherente.
  - Validación requerida: e2e + prueba RLS.
- [ ] K3-16 — Documentación: README actualizado, consolidar docs de diseño en `docs/`, borrar PNG suelto aprobado (P-20, P-22)
  - Dependencias: K3-06.
  - Archivos o módulos afectados: `README.md`, docs de la raíz.
  - Resultado esperado: documentación vigente.
  - Criterio de finalización: sin docs contradictorios.
  - Validación requerida: revisión humana.

### FASE 4 — Funcionalidades fundamentales

- [ ] K4-01 — Selector de espacio y navegación unificada (DIS-03)
  - Dependencias: K2-04, K3-10.
  - Archivos o módulos afectados: `components/header/*`, layouts.
  - Resultado esperado: acceso a ambos espacios con una cuenta.
  - Criterio de finalización: flujo e2e.
  - Validación requerida: revisión visual y de accesibilidad.
- [ ] K4-02 — Sistema de diseño: tokens y componentes base migrados por lotes (DIS-02/04/05/06)
  - Dependencias: K2-03, K3-12.
  - Archivos o módulos afectados: `components/ui`, módulos por lote.
  - Resultado esperado: consistencia visual.
  - Criterio de finalización: lotes migrados sin regresión visual.
  - Validación requerida: capturas antes/después + axe.
- [ ] K4-03 — Progreso de lectura robusto y "continuar leyendo" (LEC-07)
  - Dependencias: K3-03.
  - Archivos o módulos afectados: `leer.tsx`, `reading_progress`.
  - Resultado esperado: sincronización entre dispositivos.
  - Criterio de finalización: prueba con dos sesiones.
  - Validación requerida: e2e + RLS.
- [ ] K4-04 — Biblioteca personal (LEC-01)
  - Dependencias: K3-03, K4-01.
  - Archivos o módulos afectados: nuevo dominio `reading`.
  - Resultado esperado: estantes y seguimiento.
  - Criterio de finalización: criterios §09.
  - Validación requerida: e2e + RLS.
- [ ] K4-05 — Personalización de lectura (LEC-04)
  - Dependencias: K4-02.
  - Archivos o módulos afectados: lector, `reader_preferences`.
  - Resultado esperado: preferencias persistentes.
  - Criterio de finalización: criterios §09.
  - Validación requerida: e2e.
- [ ] K4-06 — Proyectos literarios (TAL-02)
  - Dependencias: K2-02, K3-03.
  - Archivos o módulos afectados: dominio `workshop`.
  - Resultado esperado: agrupar historias en proyectos.
  - Criterio de finalización: criterios §09.
  - Validación requerida: pruebas RLS + e2e.
- [ ] K4-07 — Fichas de personajes (TAL-03)
  - Dependencias: K4-06.
  - Archivos o módulos afectados: `workshop`.
  - Resultado esperado: CRUD privado.
  - Criterio de finalización: nadie ajeno accede.
  - Validación requerida: prueba RLS.
- [ ] K4-08 — Lugares/mapas, cronologías y relaciones (TAL-04/05/06)
  - Dependencias: K4-07.
  - Archivos o módulos afectados: `workshop`.
  - Resultado esperado: recursos vinculados.
  - Criterio de finalización: criterios §09 (una subtarea por entrega).
  - Validación requerida: pruebas.
- [ ] K4-09 — Colecciones y series (ORG-01/02)
  - Dependencias: K3-03.
  - Archivos o módulos afectados: `publishing`.
  - Resultado esperado: organización de obras.
  - Criterio de finalización: criterios §09.
  - Validación requerida: e2e.
- [ ] K4-10 — Publicación selectiva con versiones públicas (ORG-04)
  - Dependencias: K4-07, D-04.
  - Archivos o módulos afectados: `publishing`.
  - Resultado esperado: lo privado nunca se filtra.
  - Criterio de finalización: pruebas RLS de no-fuga.
  - Validación requerida: revisión de seguridad.
- [ ] K4-11 — Administración protegida: usuarios, moderación, reportes, permisos, auditoría (ADM-01…05)
  - Dependencias: K3-10, K4-10.
  - Archivos o módulos afectados: reemplazo de `AdminPanelPage.tsx`; `moderation`.
  - Resultado esperado: acciones solo para administradores y auditadas.
  - Criterio de finalización: pruebas de permisos y registro de auditoría.
  - Validación requerida: revisión de seguridad.

### FASE 5 — Experiencias avanzadas e IA

- [ ] K5-01 — Backend del corrector IA con cuotas (IAE-01)
  - Dependencias: K1-05, K3-09, D-09.
  - Archivos o módulos afectados: `domains/ai`, `AITextCorrector.tsx`.
  - Resultado esperado: sugerencias aplicables o rechazables.
  - Criterio de finalización: cuota y consentimiento verificados.
  - Validación requerida: pruebas de límites y de privacidad.
- [ ] K5-02 — Estilo, coherencia y consulta contextual (IAE-02/03/04)
  - Dependencias: K5-01, K4-08.
  - Archivos o módulos afectados: `ai`.
  - Resultado esperado: asistente basado en material del autor.
  - Criterio de finalización: evaluación con casos fijos.
  - Validación requerida: informe de calidad y costo.
- [ ] K5-03 — Estanterías virtuales inmersivas desactivables (LEC-03)
  - Dependencias: K4-04, K4-02.
  - Archivos o módulos afectados: `reading`, `DomeGallery`/nuevo.
  - Resultado esperado: modo inmersivo opcional.
  - Criterio de finalización: modo ligero por defecto; presupuesto de rendimiento cumplido.
  - Validación requerida: Lighthouse móvil.
- [ ] K5-04 — Descubrimiento y recomendaciones (LEC-05) y universos (LEC-06, ORG-03)
  - Dependencias: K4-04, K4-09.
  - Archivos o módulos afectados: `discovery`, `publishing`.
  - Resultado esperado: recomendaciones explicables.
  - Criterio de finalización: criterios §09.
  - Validación requerida: pruebas y revisión de privacidad.
- [ ] K5-05 — Gamificación opcional (GAM-01)
  - Dependencias: K4-03.
  - Archivos o módulos afectados: `engagement`.
  - Resultado esperado: capa 100 % desactivable.
  - Criterio de finalización: desactivar elimina toda la UI y el cálculo.
  - Validación requerida: e2e con ambos estados.

### FASE 6 — Narración interpretativa y optimizaciones

- [ ] K6-01 — Decisión go/no-go de narración (D-10) con costos y derechos
  - Dependencias: K1-06.
  - Archivos o módulos afectados: §14.
  - Resultado esperado: decisión aprobada.
  - Criterio de finalización: estado actualizado.
  - Validación requerida: aprobación humana.
- [ ] K6-02 — Prototipo TTS por capítulo con caché (NAR-01)
  - Dependencias: K6-01.
  - Archivos o módulos afectados: `narration`, bucket de audio.
  - Resultado esperado: audio reproducible.
  - Criterio de finalización: costo por capítulo medido.
  - Validación requerida: informe de costo y calidad.
- [ ] K6-03 — Voces por personaje, pronunciaciones y sincronización (NAR-02/03/04)
  - Dependencias: K6-02, K4-07.
  - Archivos o módulos afectados: `narration`, lector.
  - Resultado esperado: narración interpretativa configurable.
  - Criterio de finalización: criterios §09.
  - Validación requerida: pruebas con autores.
- [ ] K6-04 — Optimización global (peso, caché, índices, presupuesto de costos)
  - Dependencias: K5-*, K6-02.
  - Archivos o módulos afectados: transversal.
  - Resultado esperado: métricas dentro de objetivos.
  - Criterio de finalización: comparativa con línea base K0-06.
  - Validación requerida: informes Lighthouse y de costos.

**Total de tareas en el checklist: 57** (Fase 0: 9 · Fase 1: 6 · Fase 2: 6 · Fase 3: 16 · Fase 4: 11 · Fase 5: 5 · Fase 6: 4); completadas con limitaciones: 2 (K0-02, K0-03). Actualizar esta cifra al añadir tareas.
**Nota de prioridad:** el hotfix de seguridad (EST-09 / migraciones M1–M4 del plan de remediación) **se adelanta a cualquier otra tarea de Fase 3** y no tiene aún ID de checklist propio: se registrará como K3-00 cuando el usuario lo apruebe. K3-03 queda subsumida en M5–M7.

---

## 17. Seguimiento del progreso

| Fecha | Tarea | Estado | Evidencia | Incidencias | Siguiente paso |
|---|---|---|---|---|---|
| 2026-11-18 | K-AUD — Auditoría inicial en solo lectura y creación de este documento | Completada | Este archivo; lectura de repo (`git ls-files`, `package.json`, `src/**`); listado de proyectos Supabase (Kolla = INACTIVE) | BD remota inaccesible (pausada); build/lint/tsc **no ejecutados** | K0-01 (con aprobación) |
| 2026-11-18 | K0-02 — Reactivar Supabase "Kolla" y respaldar | Completada (con límites) | Proyecto `ACTIVE_HEALTHY`; respaldo lógico `D:\VEXORA\FOREGE\backups\kolla-supabase-2026-11-18\data.json` (SHA-256 `21ea42d0…0560`; 39.658 bytes; conteos y 19.325 caracteres de capítulos verificados contra la BD) | Respaldo **no es pg_dump**: sin `auth.users`, esquema ni RLS; el proyecto vuelve a poder pausarse por inactividad | Hacer respaldo completo desde el Dashboard (Database → Backups) o `pg_dump` |
| 2026-11-18 | K0-03 — Volcado de esquema/RLS (primer corte) | En curso *(estado anterior, superado por la fila siguiente)* | Tablas, políticas, funciones, triggers y vista leídos por SQL de solo lectura; resumen en §02.8 | Sin DDL completo en `docs/db/`; sin advisors | Guardar DDL y ejecutar advisors |
| 2026-11-18 | K0-03 — **Cierre** | **Completada con limitaciones registradas** | `docs/db/` (README + 01…05) y `docs/security/KOLLA_SECURITY_REMEDIATION_PLAN.md`; consultas de catálogo de solo lectura (`pg_class`, `pg_constraint`, `pg_indexes`, `pg_policies`, `pg_proc`, `pg_roles`, `information_schema`, `storage.*`, `pg_default_acl`); `get_advisors` security + performance (ver `docs/db/05_advisors.md`) | Vulnerabilidades **no reproducidas** (no se hicieron pruebas de explotación); Auth/PostgREST/Edge Functions no verificados; no hubo escrituras en Supabase ni en el código; el respaldo sigue siendo parcial | K0-08 (respaldo completo) → K0-09 (reproducción en sandbox) → aprobación del hotfix M1–M4 |
| 2026-11-18 | K0-08 — Análisis y preparación del respaldo completo | **En curso / bloqueada por acción del propietario** | `docs/db/backup/K0-08_RESPALDO_COMPLETO.md`; `backup-kolla.ps1` y `verify-restore.ps1` (análisis sintáctico del parser de PowerShell: 0 errores; **no ejecutados**); `fingerprint.sql`; huellas md5 de 14 tablas `public`, `auth.users`/`identities` (IDs), 51 políticas y 10 funciones calculadas en producción (solo lectura) y registradas en el documento; conteos `auth`: 6 usuarios / 7 identidades / 4 sesiones / 9 refresh tokens / 0 MFA; vault 0; plan de la organización = `free`; no hay ramas | **No existe `pg_dump`, `psql`, `docker` ni `supabase` CLI en la máquina** (comprobado); se requiere la contraseña de la base (no la uso ni la pido); Dashboard Backups probablemente no disponible en Free (sin confirmar); posible error de permisos al volcar `auth` (HIPÓTESIS, sin probar); las huellas de datos cambian si hay actividad en la app | Propietario: instalar PostgreSQL 17 (aprobación), ejecutar `backup-kolla.ps1`, luego `verify-restore.ps1`, y compartir solo el resumen (nunca el `.dump`) |
| 2026-11-18 | K0-08 — Verificación previa de herramientas, conectividad y permisos (v0.4) | **En curso / bloqueada por autorización del propietario** | **Herramientas:** 0 resultados de `pg_dump/pg_restore/psql/supabase/docker` en Program Files, Program Files (x86), ProgramData, AppData (Local\Programs, WinGet, Roaming); registro de programas (445): solo XAMPP y MySQL Connector; WSL sin distribuciones; `winget`, `tar`, `Expand-Archive` disponibles. **Alternativa oficial:** `postgresql-17.12-1-windows-x64-binaries.zip` (HEAD: HTTP 200, `application/zip`, 386.263.884 B ≈ 368 MiB; sin descargar). **Red:** `db.<ref>.supabase.co` solo AAAA (IPv6) y el PC no tiene IPv6; `aws-0/aws-1-us-east-1.pooler.supabase.com` → A (IPv4); TCP 5432 y 6543 abiertos hacia `aws-1` (sin autenticar). **Permisos (consulta de solo lectura):** `postgres` con `BYPASSRLS`, miembro de `pg_read_all_data`; 0 relaciones sin `SELECT` en `auth` (27), `public` (15) y `storage` (10); `SELECT` sobre `auth.users`/`identities` = sí. **Scripts v2:** `-PgBin`, `-ConnectOnly`, `-TempServer`; sintaxis 0 errores; **no ejecutados**; consulta de comprobación validada contra la base real | Inicio de sesión **no probado** (requiere contraseña); no se sabe si el proyecto está en `aws-0` o `aws-1` (lo dice el Dashboard); `pg_dump` real no ejecutado (puede haber errores imprevistos en `auth`); tamaño descomprimido y estructura del zip sin verificar (no se descargó); no se rastreó todo `D:\` | Propietario: **autorizar** la descarga del zip → `backup-kolla.ps1 -ConnectOnly` → respaldo → `verify-restore.ps1 -TempServer` |
| 2026-11-18 | K0-08 — Descarga, verificación y extracción de herramientas PostgreSQL 17.12 (v0.5) | **Herramientas: completadas y verificadas. K0-08 sigue EN CURSO** (falta respaldo y restauración) | `D:\tools\postgresql-17.12-1-windows-x64-binaries.zip`: 386.263.884 B, **SHA-256 `a2cd8a77…a04c` = publicado por EDB**, MD5 coincide; `D:\tools\postgresql-17.12\{bin,lib,share}`; Authenticode `Valid` (EnterpriseDB Corporation) en 7 ejecutables; `pg_dump`/`pg_restore`/`psql`/`initdb`/`pg_ctl`/`postgres --version` = **17.12**, código 0; 0 servicios PostgreSQL; PATH y registro intactos; descarga ≈ 14 min (la velocidad fue irregular) | El SHA-256 proviene del mismo origen que el archivo (integridad, no procedencia independiente; la procedencia la da la firma); el zip descomprimido total sería 961 MB pero solo se extrajeron 136,7 MB (sin pgAdmin); no se probó el arranque de `postgres`/`initdb` ni ninguna conexión | Propietario: `.\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly` |
| 2026-11-18 | K0-08 — Error en `backup-kolla.ps1 -ConnectOnly` y corrección (v0.6) | **Corregido y probado localmente; K0-08 sigue EN CURSO** | Error reportado: `se ignoró argumento extra «postgres»` / `no se pudo traducir el nombre «--port»`. **Reproducido** con host+usuario vacíos (PowerShell 5.1 elimina argumentos vacíos). Nuevo `kolla-pg-helpers.ps1`; scripts reescritos; sintaxis 0 errores; 22/22 pruebas de validación/argumentos; binarios 17.12 aceptan todas las opciones de `psql`/`pg_dump`/`pg_restore`; guardas (no interactivo, host IPv6, host mal formado, host no local, dump inexistente) detienen antes de conectar; contraseña ficticia **no aparece** en salidas/logs/errores/transcripción/historial/archivos ni en la línea de comandos de un `psql` activo; `PGPASSWORD` eliminada; sin respaldo ni servidor creados; archivos de prueba borrados | No se probó el inicio de sesión real ni el `Read-Host` interactivo; se desconoce por qué llegaron vacíos host y usuario (¿Enter sin pegar o ventana no interactiva?) | Propietario: reintentar `-ConnectOnly` en una ventana de PowerShell normal y comprobar el resumen "Conexión: host=… usuario=…" |
| 2026-11-18 | Corrección documental del Plan (v0.2) | Completada | Sección "ESTADO ACTUAL", §02.9, §13 R-01, §15-1, §16 | Se conservó el historial (texto anterior tachado o marcado como superado) | — |
| | | | | | |

**Estados válidos:** No iniciada · En curso · Bloqueada · En revisión · Completada (solo con evidencia).

---

## 18. Próxima acción recomendada

**(Actualizado 2026-11-18, v0.6) El `-ConnectOnly` falló por un error del script (argumentos vacíos eliminados por PowerShell 5.1), ya corregido y probado localmente; ver `docs/db/backup/K0-08_RESPALDO_COMPLETO.md` §0.7 y reintentar en una ventana de PowerShell normal.** *(Texto de la v0.5:)* **K0-02 y K0-03 están completadas con limitaciones. Las herramientas de K0-08 ya están listas y verificadas en `D:\tools\postgresql-17.12\bin`. La siguiente acción es tuya: ejecutar `.\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly` (solo comprueba conexión y permisos; no crea archivos) y, si sale bien, el respaldo real y `verify-restore.ps1 -TempServer` (detalle en `docs/db/backup/K0-08_RESPALDO_COMPLETO.md` §4 y §5). Necesitarás el host del Session pooler, el usuario `postgres.<ref>` y la contraseña de la base (se piden de forma oculta). Comparte solo el resumen del resultado, nunca el `.dump`.**

*(Texto de la v0.3: «Sigue los pasos de §4 (instalar PostgreSQL 17 → …)». Se sustituyó "instalar" por "descomprimir el zip oficial" para no instalar servidor ni tocar el PATH.)*

*(Texto de la versión 0.2 de esta sección: «realizar un respaldo COMPLETO de PostgreSQL (Dashboard → Database → Backups, o `pg_dump`) y verificar que se puede restaurar». Se precisó porque el plan es Free y el Dashboard probablemente no ofrece copias.)*

Por qué esta y no otra:
1. Es **prerrequisito de toda corrección**: cualquier migración sobre datos reales sin respaldo completo (incluido `auth.users`) es irreversible en la práctica; el respaldo JSON actual no basta.
2. No modifica nada, solo la ejecuta quien tiene acceso al Dashboard; es independiente de decisiones de diseño.
3. Desbloquea, en este orden: K0-09 (reproducir riesgos en un entorno aislado) → tu decisión sobre el hotfix **M1–M4** (revocar EXECUTE a `anon`, proteger `profiles.role`, eliminar `public_select_published_chapters`, filtrar `vw_library_books`) → ventana de aplicación.
4. Mientras tanto, S-01/S-02/S-03/S-11/S-12 siguen **abiertos en producción**; la urgencia es real, pero aplicar sin respaldo y sin pruebas sería el error mayor.

**Requiere tu aprobación/acción:** respaldo completo; decisión sobre el hotfix; si autorizas pruebas de solo lectura con conteos en producción (propuestas, no realizadas).

Texto de la recomendación anterior (ya ejecutada):

**K0-02 → K0-03: reactivar (con tu aprobación) el proyecto Supabase "Kolla", hacer un respaldo y volcar esquema + RLS en modo solo lectura.**

Por qué esta y no otra:
1. Es la mayor incógnita y el mayor riesgo (R-01, R-02, R-03): hoy **no sabemos qué reglas protegen los datos** y el repositorio no puede reproducir la base de datos.
2. Todo lo posterior (cuenta única, RLS, modelo de datos, borradores/publicado) depende de conocer el esquema real.
3. Es de bajo riesgo si se hace en solo lectura y tras un respaldo, y no cambia código.
4. Si prefieres no tocar el entorno remoto todavía, la alternativa inmediata y segura es **K0-01** (línea base de `lint`/`tsc`/`build`), que solo produce un informe.

*(La frase «Necesito tu decisión sobre §15-1» quedó atendida: respuesta recibida el 2026-11-18.)*

---

## 19. Anexo: Procedimiento obligatorio para ejecutar el plan

Aplica a **toda** tarea futura, sea humana o de Claude Code:

1. **Consultar este plan maestro** (estado, decisiones, dependencias).
2. **Identificar la siguiente tarea habilitada** (todas sus dependencias en estado Completada con evidencia).
3. **Verificar dependencias** y que las decisiones requeridas estén **APROBADAS** en §14 (una PROPUESTA no autoriza programar).
4. **Explicar el cambio propuesto** (archivos, impacto, riesgos, reversión).
5. **Solicitar aprobación** cuando implique una decisión funcional o arquitectónica importante, o cualquier acción sobre entornos remotos (BD, Vercel, Cloudinary).
6. **Crear respaldo o punto de recuperación** cuando corresponda (tag git, respaldo de BD antes de migraciones).
7. **Implementar únicamente el alcance aprobado.** Sin cambios oportunistas.
8. **Ejecutar pruebas** (§12) relevantes a la tarea.
9. **Registrar resultados y evidencias** (salidas, capturas, enlaces) en §17.
10. **Actualizar el checklist (§16) y el registro de progreso (§17)**; actualizar §14 si hubo decisiones.

Reglas adicionales:
- Una tarea **no se marca como completada porque se escribió código**: debe existir evidencia de que cumple sus criterios de aceptación.
- **No avanzar automáticamente** a otra tarea sin autorización.
- No acceder ni mostrar secretos ni valores de variables de entorno.
- No instalar dependencias, modificar la BD ni eliminar archivos sin aprobación explícita de la tarea correspondiente.
- Cada hallazgo nuevo se clasifica (IV / INV / PI / PD / OBS / ND) y se etiqueta (HECHO / HIPÓTESIS / PROPUESTA / DECISIÓN PENDIENTE) con su evidencia.

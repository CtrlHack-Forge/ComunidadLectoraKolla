# K2-01 — Guía de arquitectura (carpetas y dominios)

> **Responsable:** Gera · **Fecha:** 2026-12-24 · **Estado:** PROPUESTA (falta revisarla con Roger).
> Parte del Plan Maestro §06 (monolito modular con dominios). Esta guía lo aterriza a **lo que ya tenemos**, para ir ordenando sin una gran mudanza.

## 1. Idea general
Kolla sigue siendo **una sola app Next.js** (sin microservicios). El código se agrupa por **dominio** (de qué trata), no por tipo de archivo. Cada dominio es una carpeta en `src/modules/` con todo lo suyo adentro.

## 2. Cómo está hoy

```
src/
  app/          rutas de Next.js (páginas y API). Algunas tienen lógica adentro
  modules/      una carpeta por funcionalidad (biblioteca, escritura, log_in, registro…)
  components/   piezas compartidas (header, footer, ui, animate-ui, brand)
  context/      AuthContext (sesión)
  lib/          utilidades y 2 clientes de Supabase (supabase.ts, supabaseClient.ts)
  services/     auth.ts (con el ID del proyecto escrito a mano)
  hooks/ utils/ styles/
```

Lo que está bien: `modules/` ya separa por funcionalidad, y casi todas las rutas de `app/` solo importan un módulo.
Lo que hay que ordenar:
- **4 formas de conectarse a Supabase** (`lib/supabase.ts`, `lib/supabaseClient.ts`, `services/auth.ts`, clientes creados dentro de rutas). → K3-09 (Roger).
- Nombres mezclados: `log_in` / `registro` / `perfiles`, `Pages/` y `pages/`, `.css` y `.module.css`.
- Módulos vacíos o duplicados (`escritura-colaborativa`, `/biblioteca/obra/[id]`). → K3-06.

## 3. Dominios de Kolla y a dónde va cada módulo actual

| Dominio (Plan Maestro) | Carpeta destino | Hoy está en | Qué hace |
|---|---|---|---|
| **identity** (cuenta) | `modules/cuenta/` | `log_in`, `registro`, `reset`, `perfiles`, `context/AuthContext`, `services/auth.ts` | Login, registro, perfil, preferencias (tema) |
| **reading** (lector) | `modules/lectura/` | `biblioteca` | Biblioteca, ficha, lector, progreso, estantes |
| **workshop** (taller) | `modules/taller/` | `escritura` | Mis historias, capítulos, editor (privado del autor) |
| **publishing** | dentro de `taller/` por ahora | — | Pasar de borrador a publicado. Carpeta propia cuando existan versiones públicas (K4) |
| **moderation** (admin) | `modules/admin/` | `admin` | Panel de administración (K4-11) |
| **sitio** (páginas informativas) | `modules/sitio/` | `landing`, `community`, `404_not_found` | Inicio, acerca de, ayuda, términos, comunidad |
| ai, narration, engagement, discovery | se crean cuando se programen (Fases 5–6) | — | — |

**No hay que mover todo ya.** Regla: *cuando se toca un módulo por una tarea, se mueve a su carpeta nueva en el mismo PR* (y solo ese). Los nombres de las rutas (`/biblioteca`, `/escritura`) **no cambian**: solo cambia dónde vive el código.

## 4. Forma de cada módulo

```
modules/<dominio>/
  components/   piezas de pantalla solo de este dominio
  pages/        pantallas completas (las importa src/app)
  hooks/        hooks del dominio
  services/     acceso a datos: TODAS las consultas a Supabase de este dominio
  utils/        funciones puras (fáciles de probar con Vitest)
  styles/       estilos del dominio
  types.ts      tipos del dominio
```

## 5. Reglas
1. **Rutas delgadas:** un archivo de `src/app/**/page.tsx` solo lee parámetros e importa una pantalla de `modules/`. Nada de consultas a Supabase en `app/` (salvo `auth/callback` y `api/`).
2. **Consultas a la base solo en `services/`** de cada dominio, usando el **único cliente** que deje K3-09. Las pantallas no llaman a `supabase.from(...)` directamente.
3. **Un dominio no lee las tablas de otro.** Si `lectura` necesita el nombre del autor, lo pide a una función de `cuenta` (o a una vista segura en la base, como en N-06).
4. **Seguridad en la base y en el servidor**, nunca solo en la pantalla: ocultar un botón no protege nada; la regla de acceso (RLS) sí.
5. **Compartido de verdad** (botones, inputs, header, footer) va en `src/components/`. Si solo lo usa un dominio, va dentro del dominio.
6. **Utilidades generales** (ej.: `safeRedirect`, `cn`) en `src/lib/`. `src/utils/cn.ts` repite el `cn` de `lib/utils.ts`: cuando se toquen esos componentes, se importa el de `lib` y se borra `src/utils/`.
7. **Nombres:** carpetas en minúscula y con guion (`mis-historias`), componentes en `PascalCase.tsx`, estilos con `.module.css` o Tailwind (D-08), en español como el resto del proyecto.
8. **Nada de datos de ejemplo** en el código que llega a producción (como `escritura/storiesData.ts`). Los tipos van en `types.ts` (ej.: `biblioteca/data/books.ts` solo tiene el tipo `Book`).

## 6. Orden sugerido (sin tareas nuevas, aprovechando las que ya existen)
| Cuando se haga… | …se mueve |
|---|---|
| K3-09 (cliente único, Roger) | `lib/supabase*.ts` y `services/auth.ts` → `lib/supabase/` + `modules/cuenta/services/` |
| K3-15 / N-10 (lector y tema, Gera) | `modules/biblioteca` → `modules/lectura` |
| K3-10 (cuenta única) | `log_in`, `registro`, `reset`, `perfiles` → `modules/cuenta` |
| K4-06+ (taller) | `modules/escritura` → `modules/taller` |
| K4-11 (admin) | queda en `modules/admin` con su propia carpeta de rutas protegida |

## 7. Decisiones que hay que tomar con Roger
1. ¿Nombres de dominio en español (`cuenta`, `lectura`, `taller`) o en inglés como el Plan Maestro (`identity`, `reading`, `workshop`)? Propuesta: español, igual que las rutas.
2. ¿Aceptamos la regla de "mover solo lo que se toca"?

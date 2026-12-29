# K2-06b — Estrategia de pruebas

> **Responsable:** Gera · **Fecha:** 2026-12-24 · **Estado:** PROPUESTA (falta revisarla con Roger).
> La Parte A (qué corre el CI en cada PR) es de Roger, en K2-06a. Esta parte define **qué se prueba, con qué y dónde**.
> Base: Plan Maestro §12 y D-11 (Vitest + Playwright, **pendiente de aprobar**: son dependencias nuevas).

## 1. Reglas
1. **Nunca contra producción.** Las pruebas que escriben o leen permisos corren en Supabase local o en `kolla-pruebas` (ver K2-05), con datos falsos.
2. **Cada error arreglado trae su prueba** para que no vuelva (ej.: N-11 → pruebas de `safeRedirect`).
3. Lo que protege datos de usuarios (permisos de la base) se prueba **antes** que lo visual.
4. Pruebas rápidas en cada PR; las lentas (navegador) antes de unir a `main`.

## 2. Las capas

| Capa | Herramienta | Qué cubre | Dónde corre | Cuándo |
|---|---|---|---|---|
| **Estática** | `tsc --noEmit`, `eslint` (ya existen) | Errores de tipos y de estilo | CI | Cada PR |
| **Unitarias** | Vitest | Funciones sueltas: `src/lib/safeRedirect.ts`, filtros y ayudas de la biblioteca (`modules/biblioteca/utils`), `tagsHelpers.js`, el limpiador de texto del lector (N-03) | CI | Cada PR |
| **Permisos de la base** | SQL en `supabase/tests/` (formato de pgTAP, `supabase test db`) | Matriz T1–T20 del plan de seguridad: quién lee qué (T4–T8, T14, T17) y quién escribe qué (T1–T3, T9–T13, T15, T16, T18–T20) | Supabase local | Cada PR que toque `supabase/` |
| **Flujo completo (e2e)** | Playwright | Pruebas de humo K3-05: autor (registrarse → crear historia → capítulo → publicar) y lector (biblioteca → ficha → leer → progreso); enlaces del menú sin 404; login con `?redirect=` malicioso (N-11) | App local + Supabase local | Antes de unir a `main` |
| **Accesibilidad y velocidad** | Lighthouse (incluye las reglas de axe) | Inicio, login, registro, biblioteca, ficha, lector. Comparar con la línea base de K0-06 | Manual por ahora; Lighthouse CI después | Antes de publicar |
| **Pantallas** | Playwright en 3 anchos (360, 768, 1280 px) | Que nada se rompa en móvil | App local | Antes de publicar |
| **Restauración** | Script de K0-08 | Que el respaldo se pueda restaurar | Base temporal | Antes de cada migración destructiva |

## 3. Datos de prueba
- `supabase/seed.sql` (se crea en K3-02): **3 usuarios falsos** (`autora@kolla.test`, `lector@kolla.test`, `admin@kolla.test`), 2 historias (una publicada, una en borrador), capítulos publicados y en borrador, una historia borrada.
- Los dominios `.test` no existen: ningún correo sale a una persona real.
- Las pruebas SQL usan IDs fijos y falsos (como ya hace `K0-09a_pruebas_lectura.sql`) y terminan en `ROLLBACK`.

## 4. Orden para empezar (de más a menos útil)
1. **Pruebas de permisos** con lo que ya existe (`supabase/tests/K0-09a_pruebas_lectura.sql`) en cuanto haya Supabase local + esquema (K3-02).
2. **Vitest** con 3–4 archivos: `safeRedirect`, filtros de biblioteca, limpieza del lector.
3. **Playwright** con el flujo del lector (K3-05b, Gera) y del autor (K3-05a, Roger).
4. Lighthouse CI cuando el resto esté estable.

## 5. Qué se instalaría (necesita aprobación, pregunta 11 del Plan Maestro)
| Paquete | Para qué | Solo en desarrollo |
|---|---|---|
| `vitest` | Unitarias | Sí |
| `@playwright/test` | e2e y pantallas | Sí |
| Supabase CLI + Docker | Base local para permisos y e2e | No es paquete del proyecto |

Ninguno llega al navegador de los usuarios: son herramientas de desarrollo.

## 6. Decisiones que hay que tomar con Roger
1. ¿Aprobamos Vitest + Playwright (D-11)?
2. ¿Las pruebas e2e corren en el CI (más lento) o solo en local antes de unir a `main`?
3. ¿Mínimo para unir un PR? Propuesta: estática + unitarias en verde; permisos en verde si toca `supabase/`.

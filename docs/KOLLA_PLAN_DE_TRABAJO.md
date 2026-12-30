# Kolla — Plan de trabajo del equipo

> Documento **complementario** al Plan Maestro (`KOLLA_2.0_MASTER_PLAN.md`, rama `docs-kolla-2`). **No lo reemplaza ni lo modifica.** Usa los mismos IDs (`K0-01`, `K3-09`…) y las mismas fases. Las tareas marcadas **NUEVA** no están en el Plan Maestro y salieron de la revisión del 15-dic-2026.
>
> **Fecha de revisión:** 2026-12-15 · **Rama:** `develov` (igual a `main`) · **Para usar en reunión:** asignar la columna *Responsable* y actualizar *Estado*.

**Estados:** `Pendiente` · `En curso` · `Hecha sin probar` · `Hecha y probada` · `Bloqueada`
**Prioridad:** 🔴 Bloquea la publicación · 🟠 Importante, pero se puede publicar sin ella · 🟢 Después de publicar
**Dificultad:** Baja (≤ medio día) · Media (1–2 días) · Alta (3+ días)

---

## A. Estado actual

### Qué tenemos terminado
- Diseño visual nuevo (paleta Kolla, modo claro/oscuro) ya está en `main`.
- La app compila: `tsc` sin errores y `lint` con 0 errores y 14 avisos menores (probado hoy).
- **Parche de seguridad de la base de datos aplicado el 12-dic** en Supabase (un usuario ya no puede cambiarse el rol, los borradores no son públicos, las funciones peligrosas ya no se pueden usar sin sesión, tablas con protección activada).
- Auditoría completa y documentación de la base de datos (`docs/db/`, rama `docs-kolla-2`).

### Qué funciona (probado hoy sin iniciar sesión, en local contra la base real)
| Función | Resultado |
|---|---|
| Página de inicio, login, registro, recuperar contraseña | Cargan |
| Biblioteca | Funciona: muestra las 3 historias publicadas, con filtros |
| Ficha de la historia | Funciona (descripción, capítulos) |
| Lector | Funciona: muestra los 3 capítulos y el índice |
| Páginas informativas (acerca de, ayuda, términos, privacidad, comunidad: autores, eventos, premios) | Cargan |
| API de géneros/etiquetas | Funciona |

### Qué está incompleto o con problemas
| # | Problema | Dónde se ve |
|---|---|---|
| 1 | **Seguridad: el lector muestra el texto de los capítulos sin limpiarlo.** Alguien podría guardar código malicioso en un capítulo y se ejecutaría en el navegador de todos los lectores. | `leer.tsx` |
| 2 | En el lector los **párrafos aparecen pegados** (sin saltos de línea). | Lector |
| 3 | Las rutas privadas **no están protegidas**: `/escritura/mis-historias` queda en "Cargando sesión…" y `/perfil` muestra el formulario vacío con "No se encontró usuario". No hay redirección a login. | Sin `middleware` |
| 4 | **Enlaces rotos (404):** `/community/embajadores` (está en el menú), `/dashboard` (a donde va el registro de autores). | Menú / registro |
| 5 | `/test-signup` sigue publicada (página de prueba que crea usuarios). | Ruta pública |
| 6 | La ficha de la historia muestra **"Por: —"** (no aparece el nombre del autor). | Ficha |
| 7 | Estrellas de valoración muestran 0.0 en todas las historias (no hay sistema de valoración real). | Biblioteca |
| 8 | El **corrector con IA** aparece en el editor pero no existe (llama a una dirección que no existe). | Editor de capítulos |
| 9 | Aparecen errores 406 en la consola del navegador al cargar inicio/biblioteca (consulta que no encuentra datos). Por investigar. | Consola |
| 10 | Panel de administración existe en código pero **no tiene ruta** y no está protegido. | `AdminPanelPage` |
| 11 | La subida de portadas (Cloudinary) no está protegida contra abuso y deja mensajes de depuración. | Subir portada |
| 12 | El ID del proyecto de Supabase está escrito a mano en el código (`services/auth.ts`); hay 4 formas distintas de conectarse a Supabase; Firebase sin uso. | Código |
| 13 | **No hay pruebas automáticas ni CI** (nada revisa que no rompamos algo). | Repo |
| 14 | El parche del 12-dic **no está guardado en el repo** (solo existe en Supabase) y **nunca se probó** (no sabemos si lo que debía quedar cerrado realmente lo está). | Supabase |
| 15 | No sabemos si existe un **respaldo completo** de la base (plan gratuito, sin copias automáticas). | Supabase |
| 16 | Sigue pendiente ordenar las reglas de acceso (hay ~17 reglas en capítulos, muchas repetidas) y quitar permisos de más. | Supabase |
| 17 | Hay que revisar la configuración de login (Auth) en el Dashboard. | Supabase Dashboard |
| 18 | **Modo claro: la paleta existe y se ve bien, pero el usuario no puede activarla.** No hay botón de tema en el encabezado (solo existe en `/reset`). **El sitio guarda automáticamente el tema de la primera visita (el del navegador) como si el usuario lo hubiera elegido, y desde entonces ignora los cambios del navegador**: si la primera vez estaba en oscuro, se queda en oscuro y no hay forma de cambiarlo (probado en la versión de producción). El lector tiene su propio botón "Tema" que solo cambia el lector y no el resto del sitio. | Encabezado / lector |

### Qué falta desarrollar (Kolla 2.0)
Botón de tema claro/oscuro, cuenta única (sin elegir lector/escritor), selector de espacio, biblioteca personal, "continuar leyendo", proyectos y fichas de personajes, colecciones/sagas, panel de administración, corrector con IA real, gamificación, narración con voz. Todo esto está **congelado** hasta cerrar lo de seguridad (regla del Plan Maestro).

### Qué NO se pudo probar (pendiente de verificación)
Todo lo que necesita sesión o escribir datos reales: iniciar sesión, registrarse, entrar con Google, crear/editar/borrar historia o capítulo, publicar, guardar progreso de lectura, editar perfil, subir portada. La vista móvil solo se vio en una ventana angosta, no en un teléfono real. Se probarán en un entorno aislado (ver K0-09 / K3-05).

---

## B. Fases y tareas

> Las fases siguen el Plan Maestro (0 a 6). **No hace falta terminar una fase completa para empezar otra**: lo que importa son las dependencias de cada tarea.

### Fase 0 — Auditoría y diagnóstico
- **Qué queremos:** saber con certeza en qué estado está todo y tener un respaldo antes de seguir tocando la base.
- **Antes de empezar:** nada.
- **En paralelo:** todo lo de esta fase es independiente entre sí, salvo K0-09 (necesita K0-08 o un entorno de pruebas).
- **Resultado:** respaldo completo verificado, línea base de calidad y confirmación de que el parche del 12-dic funciona.

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K0-08 | Hacer el **respaldo completo** de la base (incluye usuarios) y probar que se puede restaurar | 🔴 | Contraseña de la base (solo el dueño) | Media | En curso (scripts listos, falta ejecutarlo) | Roger |
| N-01 | **NUEVA** — Guardar en el repo el parche de seguridad del 12-dic (`supabase/migrations`) con su versión para deshacerlo | 🔴 | — | Baja | Hecha y probada (17-dic: archivo idéntico al de Supabase, MD5; reversión escrita sin probar — `supabase/`) | Gera |
| K0-09a | **Probar que el parche funciona** (matriz de pruebas T1–T20 del plan de seguridad) en un entorno aislado con datos falsos — **Parte A — pruebas de lectura:** qué ve cada persona (T4–T8, T14, T17) | 🔴 | K0-08 o K3-02 | Alta | En curso (17-dic: catálogo verificado; script `supabase/tests/K0-09a_pruebas_lectura.sql` listo, falta ejecutarlo en entorno aislado) | Gera |
| K0-09b | **Probar que el parche funciona** (matriz de pruebas T1–T20 del plan de seguridad) en un entorno aislado con datos falsos — **Parte B — pruebas de escritura y funciones:** qué puede cambiar cada persona (T1–T3, T9–T13, T15, T16, T18–T20) | 🔴 | K0-08 o K3-02 | Alta | Pendiente | Roger |
| K0-07 | Revisar la configuración de login (Auth) en Dashboard: direcciones permitidas, confirmación de correo, Google, y revisar registros de uso indebido | 🔴 | Acceso al Dashboard | Baja | En curso (23-dic: Dashboard revisado y comodín `*-starlabs3.vercel.app` quitado; faltan decisiones con Roger, límites, sesiones y logs de API. Ver `docs/fases-0-1/F0_K0-07_revision_auth.md`) | Gera |
| K0-04 | Revisar la configuración de Cloudinary (restricciones del preset) | 🟠 | Acceso al panel | Baja | Pendiente | Roger |
| K0-01 | Línea base técnica: `lint`, `tsc`, `build` | 🟠 | — | Baja | Hecha y probada (17-dic: `tsc` 0 errores, `lint` 0 errores/14 avisos, `build` OK) | Gera |
| K0-05 | Revisión visual de la landing y flujos (claro/oscuro, móvil) | 🟠 | K0-01 | Baja | Pendiente | Roger |
| K0-06 | Medir accesibilidad y rendimiento (axe + Lighthouse) | 🟢 | K0-01 | Baja | Hecha y probada (24-dic: línea base de 6 páginas; ver `docs/fases-0-1/F0_informe_gera.md` §6) | Gera |
| K0-02 | Reactivar Supabase y respaldo parcial | — | — | — | Hecha y probada (con limitaciones) | Roger |
| K0-03 | Documentar esquema, permisos y avisos de Supabase | — | — | — | Hecha y probada (con limitaciones) | Gera |

### Fase 1 — Definición funcional (decisiones)
- **Qué queremos:** decidir qué se va a construir y cómo, antes de programar lo nuevo.
- **Antes de empezar:** nada. Son reuniones y decisiones, no código.
- **En paralelo:** todas entre sí. Además, **no bloquean** el arreglo de seguridad ni la primera publicación (salvo K1-01 en lo mínimo: qué hacer con el registro).
- **Resultado:** decisiones firmadas en el Plan Maestro (§14).

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K1-01 | Decidir **cuenta única** (¿se quita elegir lector/escritor al registrarse?) y qué pasa con los roles actuales | 🔴 (solo lo mínimo) | — | Baja | Pendiente | Roger |
| K1-02 | Definir el **MVP de Kolla 2.0** y ordenar el backlog | 🟠 | — | Baja | Hecha (MVP aprobado con Roger; ver `docs/fases-0-1/F1_K1-02_mvp_backlog.md`) | Gera |
| K1-03 | Decidir imágenes: ¿Cloudinary firmado o Supabase Storage? | 🟠 | K0-04 | Baja | Pendiente | Roger |
| K1-04 | Reglas de publicación: qué es público, spoilers, contenido adulto, moderación | 🟠 | — | Media | En curso (reglas aprobadas con Roger; **falta definir el acceso de administradores a borradores**. Ver `docs/fases-0-1/F1_K1-04_reglas_publicacion.md`) | Gera |
| K1-05 | Investigar IA (proveedores, costos, privacidad) | 🟢 | — | Media | Pendiente | Roger |
| K1-06 | Evaluar costos y derechos de la narración con voz | 🟢 | K1-05 | Media | Pendiente | Roger |
| N-02 | **NUEVA** — Decidir si las historias en estado `active` son públicas igual que `published` (D-17) | 🔴 | — | Baja | Hecha (aprobada con Roger: solo `published` es pública y se elimina `active`; ver `docs/fases-0-1/F1_N-02_estado_active.md`. El cambio en la base se hace en K3-03a) | Gera |

### Fase 2 — Arquitectura y diseño
- **Qué queremos:** dejar por escrito cómo se organizará lo nuevo (datos, diseño, navegación, pruebas).
- **Antes de empezar:** K1-01 y K1-02 para las partes de datos y navegación.
- **En paralelo:** K2-03 (diseño) y K2-06 (CI) pueden hacerse ya; no dependen de las decisiones de Fase 1.
- **Resultado:** guías aprobadas; **ninguna bloquea la publicación**.

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K2-05 | Estrategia de migraciones y entornos (local / preview / producción) | 🔴 | K0-02 | Media | Hecha sin probar (24-dic: propuesta en `docs/fase-2/K2-05_migraciones_y_entornos.md`; falta revisarla con Roger) | Gera |
| K2-06a | Definir cómo serán el CI y las pruebas — **Parte A — diseñar el CI** (qué se revisa en cada PR) | 🔴 | — | Baja | Pendiente | Roger |
| K2-06b | Definir cómo serán el CI y las pruebas — **Parte B — diseñar la estrategia de pruebas** (base de datos y permisos, unitarias, e2e) | 🔴 | — | Baja | Hecha sin probar (24-dic: propuesta en `docs/fase-2/K2-06b_estrategia_de_pruebas.md`; falta revisarla con Roger y aprobar D-11) | Gera |
| K2-02 | Modelo de datos detallado y tabla de permisos (quién puede qué) | 🟠 | K1-01, K1-04 | Alta | Pendiente | Roger |
| K2-03 | Sistema de diseño (colores, componentes, animaciones) | 🟠 | K0-05 | Media | Pendiente | Roger |
| K2-04 | Mapa de navegación y selector de espacio escritor/lector | 🟢 | K1-01 | Media | Pendiente | Gera |
| K2-01 | Guía de arquitectura (carpetas y dominios) | 🟢 | K1-02 | Baja | Hecha sin probar (24-dic: propuesta en `docs/fase-2/K2-01_guia_de_arquitectura.md`; falta revisarla con Roger) | Gera |

### Fase 3 — Estabilización (dejar sano lo que ya existe)
- **Qué queremos:** que lo actual sea seguro y no se rompa. **Es la fase que decide cuándo publicamos.**
- **Antes de empezar:** K0-08 (respaldo) para tocar la base; K3-04 (CI) conviene antes de refactorizar.
- **En paralelo:** hay dos carriles que casi no se pisan: **base de datos** (K3-02, K3-03, K3-10) y **aplicación** (K3-06 a K3-16).
- **Resultado:** versión segura y estable con lo que ya existe → **primer punto de publicación**.

**Seguridad de la aplicación**

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| N-03 | **NUEVA** — **Proteger el contenido de los capítulos contra código malicioso** | 🔴 | — | Baja | Hecha y probada (cambio en `20c087a`. 26-dic: capítulo simulado con `script`, `img onerror`, `svg onload`, enlace `javascript:` e `iframe`: todo se muestra como texto y nada se ejecuta; los párrafos se respetan. Sin escribir en la base) | Gera |
| N-04 | **NUEVA** — Revisar si ya hay código sospechoso guardado en capítulos, descripciones o biografías, y limpiarlo | 🔴 | K0-08 | Baja | Pendiente | Roger |
| K3-15 | **Lector:** pedir solo capítulos publicados, respetar los saltos de línea (párrafos) y unir el tema con el de toda la app | 🔴 | N-03 | Media | Hecha y probada (24-dic: pide solo `is_published = true`, usa el tema global en lugar de `lectorTheme`, los saltos de línea ya venían de N-03; accesibilidad del lector 89 → 95. 25-dic: probado con sesión, el borrador del propio autor no aparece en el lector) | Gera |
| K3-09 | **Un solo cliente de Supabase + `middleware`** que proteja `/escritura`, `/perfil` y redirija a login sin sesión | 🔴 | K3-04 (recomendado) | Alta | Pendiente | Roger |
| K3-06 | Borrar `/test-signup` y archivos muertos (stub colaborativo, datos de ejemplo, `obra/[id]` duplicada) | 🔴 | — | Baja | Hecha y probada (24-dic: `/test-signup` da 404, `obra/[id]` redirige a `ver-info`, build y `tsc` OK. La cuenta `a@a.com` no existe en Auth, no hay nada que borrar en la base) | Gera |
| K3-07 | Arreglar enlaces rotos: `/dashboard`, `/community/embajadores`, llamada a `toggle` | 🔴 | K1-01 | Baja | Pendiente (30-dic: Gera corrigió el botón "Explora historias" del inicio, que iba a `/explore` y ahora va a `/biblioteca`; lo demás sigue pendiente) | Roger |
| K3-08 | Ocultar el corrector con IA hasta que exista de verdad | 🔴 | — | Baja | Hecha y probada (24-dic: interruptor `AI_CORRECTOR_ENABLED = false` en `modules/escritura/config.ts` oculta el botón y el panel al crear y editar capítulos; build OK. 25-dic: comprobado con sesión al crear y al editar capítulo) | Gera |
| K3-14 | Proteger la subida de portadas (límites, sin mensajes de depuración) | 🟠 | K1-03 | Media | Pendiente | Roger |
| K3-11 | Quitar Firebase y el ID de Supabase escrito a mano | 🟠 | K3-09 | Baja | Pendiente | Roger |
| N-05 | **NUEVA** — Añadir cabeceras de seguridad al sitio (CSP, etc.) | 🟠 | N-03 | Media | Hecha y probada en local (26-dic: CSP, `X-Frame-Options`, `nosniff`, `Referrer-Policy` y `Permissions-Policy` en `next.config.js`; pantallas principales sin bloqueos, con y sin sesión. La CSP permite scripts escritos en la página (`unsafe-inline`) porque Next.js los usa; endurecerla exige nonces. **Un servicio externo nuevo hay que sumarlo a esa lista.** Falta probar la subida de imágenes a Cloudinary y verlo en Vercel) | Gera |
| N-06a | **NUEVA** — Mostrar el **nombre del autor** en la ficha (hoy sale "Por: —") — **Parte A (base de datos):** exponer de forma segura solo nombre y avatar del autor | 🟠 | K3-03 | Media | Pendiente | Roger |
| N-06b | **NUEVA** — Mostrar el **nombre del autor** en la ficha (hoy sale "Por: —") — **Parte B (pantalla):** mostrar el nombre del autor en la ficha | 🟠 | K3-03 | Media | Pendiente | Gera |
| N-07 | **NUEVA** — Investigar los errores 406 de la consola | 🟠 | — | Baja | Pendiente | Roger |
| N-11 | **NUEVA** — **Login: aceptar solo destinos internos** en `?redirect=` (hoy `/login?redirect=//otro-sitio.com` manda a la persona fuera de Kolla tras entrar, con correo o con Google) | 🔴 | — | Baja | Hecha (24-dic: `src/lib/safeRedirect.ts`, 16 casos comprobados. 25-dic: login real con `?redirect=//google.com` se queda en Kolla. 26-dic: con respuesta simulada, un destino interno se respeta; con Google se comprobó la dirección de regreso que se envía, sin completar la entrada) | Gera |

**Base de datos**

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K3-00 | Parche de seguridad M1–M5 (funciones, rol, borradores, vista, tablas sin protección) | 🔴 | K0-08 | — | **Hecha sin probar** (aplicada 12-dic) | Roger |
| K3-02 | Guardar el esquema completo en el repo (`supabase/migrations`) para poder recrear la base | 🔴 | K2-05, N-01 | Media | Pendiente | Gera |
| K3-03a | Ordenar y probar las reglas de acceso (de ~17 en capítulos a ~5), ocultar capítulos de historias borradas, limitar permisos de más, vista segura — **Parte A — reglas de lectura** (capítulos, historias, etiquetas) y ocultar capítulos de historias borradas | 🟠 | K0-09, N-02 | Alta | Pendiente | Gera |
| K3-03b | Ordenar y probar las reglas de acceso (de ~17 en capítulos a ~5), ocultar capítulos de historias borradas, limitar permisos de más, vista segura — **Parte B — reglas de escritura**, quitar permisos de más y dejar la vista segura | 🟠 | K0-09, N-02 | Alta | Pendiente | Roger |
| N-08 | **NUEVA** — Requisitos de contraseña y revisión de redirecciones de login (sin protección contra contraseñas filtradas) | 🔴 | K0-07 | Baja | Hecha (26-dic: Kolla pide 8 caracteres con mayúscula, minúscula y número en registro y cambio de contraseña, probado sin crear cuentas; redirecciones ya revisadas en K0-07; se descarta la protección contra contraseñas filtradas, es del plan Pro y no se va a pagar) | Gera |
| K3-10a | Cuenta única: sacar el rol de los datos que edita el usuario y ordenar los roles — **Parte A (base de datos):** ordenar roles y sacar el rol de los datos editables | 🟢 | K1-01, K3-03, K3-09 | Alta | Pendiente | Gera |
| K3-10b | Cuenta única: sacar el rol de los datos que edita el usuario y ordenar los roles — **Parte B (pantallas):** registro sin elegir rol y redirección tras el login | 🟢 | K1-01, K3-03, K3-09 | Alta | Pendiente | Roger |

**Calidad y limpieza**

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K3-01 | Punto de recuperación (etiqueta en git + respaldo vigente) | 🔴 | K0-08 | Baja | Pendiente | Roger |
| K3-04 | CI mínimo (revisar lint, tipos y build en cada PR) | 🔴 | — | Baja | Pendiente | Roger |
| K3-05a | Pruebas automáticas de humo: registrarse → crear historia → capítulo → publicar → leer; enlaces sin 404 — **Parte A — flujo del autor:** registrarse → crear historia → capítulo → publicar | 🔴 | K3-04 | Alta | Pendiente | Roger |
| K3-05b | Pruebas automáticas de humo: registrarse → crear historia → capítulo → publicar → leer; enlaces sin 404 — **Parte B — flujo del lector:** leer, progreso y enlaces sin 404 | 🔴 | K3-04 | Alta | Pendiente | Gera |
| K3-12 | Ordenar la configuración (`next.config`, estilos duplicados, `luxe.json`, imágenes) | 🟠 | K3-05 | Baja | Pendiente | Gera |
| K3-13 | Declarar o quitar `framer-motion` y unificar animaciones | 🟠 | K3-05 | Media | En curso (26-dic: el inicio ya usa una sola entrada en CSS, las portadas comparten el filtro de la paleta y todo el sitio respeta "menos movimiento"; libros 3D interactivos en portada, estantes y comentarios, hechos sin librerías. Falta quitar `framer-motion` de biblioteca, perfil y mis historias) | Gera |
| K3-16 | README actualizado y documentos de diseño en `docs/` | 🟠 | K3-06 | Baja | Hecha (24-dic: README nuevo con stack real, reglas, rutas y documentos; 5 documentos de diseño y la hoja del sistema visual movidos a `docs/diseno/` sin cambiar su contenido) | Gera |
| N-09 | **NUEVA** — Revisar dependencias con `npm audit` | 🟠 | — | Baja | Pendiente | Roger |
| N-12 | **NUEVA** — **Interfaz: encabezado único en todas las pantallas** y arreglo de menús encimados y desfases | 🟠 | — | Media | Hecha (25-dic: `Header` se dibuja una sola vez en `src/app/providers.tsx`, **las páginas ya no deben incluirlo**; fondo y borde propios; menús del perfil y del celular reubicados, el del celular suma Perfil y Cerrar sesión; estilos de cada página limitados a esa página para que no se mezclen. Revisado en 20 pantallas a 1366 y 375 px. 26-dic: el mismo `Header` muestra una versión corta a visitantes y la completa, con buscador que funciona, a quien inició sesión; Autores, Eventos, Premios, Acerca de y Ayuda comparten el estilo del inicio con `src/components/info/InfoPage.tsx`, sin fechas ni funciones que no existen. Falta un correo de contacto real: el dominio de `soporte@` y `privacidad@` no existe. **Avisar a Roger: toca `header/*`, que también usa K3-07**) | Gera |
| N-10 | **NUEVA** — **Añadir un selector de tema en el encabezado con 3 opciones: Sistema / Claro / Oscuro**, que recuerde la elección del usuario (hoy guarda el tema de la primera visita y después ignora los cambios del navegador, por eso se queda en oscuro) y que el lector use el mismo tema | 🟠 | K3-15 (el lector comparte código) | Baja | Hecha y probada (26-dic: selector Sistema / Claro / Oscuro en el encabezado y en el menú del celular; recuerda la elección, sigue al navegador en "Sistema" y vale también para el lector. El tema guardado sin elegir por la versión anterior se descarta. Se quitó el botón repetido de `/reset`. **Hecha antes que K3-07: avisar a Roger, toca `header/*`**) | Gera |

### Fase 4 — Funcionalidades fundamentales (Kolla 2.0)
- **Qué queremos:** que Kolla pase de "biblioteca + gestor de historias" a tener los dos espacios (escritor y lector) con una sola cuenta.
- **Antes de empezar:** lo 🔴 de la Fase 3 terminado, y K1-01, K1-02, K2-02 decididos.
- **En paralelo:** diseño (K4-02) y lector (K4-03, K4-05) pueden ir a la vez que taller (K4-06 a K4-08).
- **Resultado:** MVP de Kolla 2.0.

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K4-01 | Selector de espacio escritor/lector y navegación unificada | 🟠 | K2-04, K3-10 | Media | Pendiente | Gera |
| K4-02a | Sistema de diseño aplicado por lotes + accesibilidad — **Parte A — lote público:** inicio, biblioteca, ficha, login y registro | 🟠 | K2-03, K3-12 | Alta | Pendiente | Roger |
| K4-02b | Sistema de diseño aplicado por lotes + accesibilidad — **Parte B — lote escritor/lector:** mis historias, capítulos, lector, perfil | 🟠 | K2-03, K3-12 | Alta | Pendiente | Gera |
| K4-03 | "Continuar leyendo" y progreso entre dispositivos | 🟠 | K3-03 | Baja | Pendiente | Gera |
| K4-04 | Biblioteca personal (estantes, seguir, guardar) | 🟠 | K3-03, K4-01 | Media | Pendiente | Gera |
| K4-05 | Personalizar la lectura (letra, ancho, tema) | 🟢 | K4-02 | Media | Pendiente | Gera |
| K4-06 | Proyectos literarios | 🟠 | K2-02, K3-03 | Media | Pendiente | Roger |
| K4-07 | Fichas de personajes | 🟠 | K4-06 | Media | Pendiente | Roger |
| K4-08 | Lugares, cronologías y relaciones | 🟢 | K4-07 | Alta | Pendiente | Roger |
| K4-09 | Colecciones y series | 🟢 | K3-03 | Media | Pendiente | Roger |
| K4-10 | Publicar solo lo elegido (versiones públicas anti-spoilers) | 🟢 | K4-07 | Alta | Pendiente | Roger |
| K4-11a | Panel de administración protegido (usuarios, moderación, reportes, registro de acciones) — **Parte A (base de datos):** permisos de admin, moderación y registro de acciones | 🟠 | K3-10 | Alta | Pendiente | Roger |
| K4-11b | Panel de administración protegido (usuarios, moderación, reportes, registro de acciones) — **Parte B (pantallas):** panel de administración | 🟠 | K3-10 | Alta | Pendiente | Gera |

**Aprobado con Roger (K1-02):** el panel mínimo de usuarios e historias no depende de las fichas públicas (K4-10). La moderación de fichas se define cuando se desarrolle esa función.

### Fase 5 — Experiencias avanzadas e IA
- **Qué queremos:** capas opcionales que el usuario puede apagar.
- **Antes de empezar:** Fase 4 estable, y decididos presupuesto y privacidad de IA (K1-05).
- **En paralelo:** gamificación (K5-05) es independiente de la IA.
- **Resultado:** funciones avanzadas, cada una desactivable.

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K5-01a | Corrector con IA real (con límite por usuario y consentimiento) — **Parte A (servidor):** endpoint con límite por usuario y consentimiento | 🟢 | K1-05, K3-09 | Alta | Pendiente | Roger |
| K5-01b | Corrector con IA real (con límite por usuario y consentimiento) — **Parte B (pantalla):** aceptar o rechazar cada sugerencia | 🟢 | K1-05, K3-09 | Alta | Pendiente | Gera |
| K5-02 | IA avanzada: estilo, coherencia, consultas sobre el material del autor | 🟢 | K5-01, K4-08 | Alta | Pendiente | Roger |
| K5-03 | Estanterías virtuales inmersivas (opcionales) | 🟢 | K4-04, K4-02 | Alta | Pendiente | Gera |
| K5-04 | Recomendaciones y universos compartidos | 🟢 | K4-04, K4-09 | Alta | Pendiente | Roger |
| K5-05 | Gamificación opcional | 🟢 | K4-03 | Alta | Pendiente | Gera |

### Fase 6 — Narración y optimización
- **Qué queremos:** audio por capítulo y dejar todo rápido y con costos controlados.
- **Antes de empezar:** decisión de costos y derechos (K6-01).
- **En paralelo:** la optimización (K6-04) se puede ir haciendo desde la Fase 4.
- **Resultado:** narración por capítulo y métricas dentro de lo acordado.

| ID | Tarea | Prioridad | Dependencias | Dificultad | Estado | Responsable |
|---|---|---|---|---|---|---|
| K6-01 | Decidir si se hace narración (costos y derechos) | 🟢 | K1-06 | Baja | Pendiente | Roger |
| K6-02a | Prototipo de texto a voz por capítulo — **Parte A (servidor):** generar y guardar el audio | 🟢 | K6-01 | Alta | Pendiente | Roger |
| K6-02b | Prototipo de texto a voz por capítulo — **Parte B (pantalla):** reproductor con controles | 🟢 | K6-01 | Alta | Pendiente | Gera |
| K6-03a | Voces por personaje, pronunciaciones y sincronización — **Parte A (servidor):** voces por personaje y pronunciaciones | 🟢 | K6-02, K4-07 | Alta | Pendiente | Roger |
| K6-03b | Voces por personaje, pronunciaciones y sincronización — **Parte B (pantalla):** configuración y resaltado sincronizado | 🟢 | K6-02, K4-07 | Alta | Pendiente | Gera |
| K6-04 | Optimización general (peso, velocidad, costos) | 🟢 | K0-06 | Media | En curso (26-dic, primera parte: inicio sin espera de sesión, letras servidas por el sitio, menús sin librería de animación, galería bajo demanda; resultados en `docs/fases-0-1/F0_informe_gera.md` §7. Falta: biblioteca y perfil (animaciones, K3-13) y volver a medir publicado. **Avisar a Roger: toca `header/*`**) | Gera |

---

## C. Trabajo simultáneo

### Lo que podemos empezar hoy mismo (no depende de nada)
- **N-03** Proteger el contenido de los capítulos (la más urgente).
- **K3-06** Borrar `/test-signup` y archivos muertos.
- **K3-08** Ocultar el corrector con IA.
- **K3-04** CI mínimo.
- **K0-08** Respaldo completo *(solo quien tenga la contraseña de la base)*.
- **N-01** Guardar el parche del 12-dic en el repo.
- **K0-07 / N-08** Revisar y ajustar Auth en el Dashboard *(solo quien tenga acceso)*.
- **K1-01 / N-02** Decisiones pendientes (se pueden resolver en la misma reunión).
- **N-09, N-07, K0-05** Revisiones sin riesgo.

### Dos carriles para repartirnos (casi no se pisan)
| Carril | Qué incluye | Tipo de trabajo |
|---|---|---|
| **Carril 1 — Base de datos y Supabase** | K0-08, N-01, K0-09, K0-07, N-08, K3-02, K3-03, K3-10 | SQL, Dashboard, pruebas de permisos |
| **Carril 2 — Aplicación (código web)** | N-03, K3-15, K3-06, K3-07, K3-08, K3-09, K3-11, K3-14, K3-04/05, N-05/06 | Código Next.js |

El **diseño** (K0-05, K2-03, K4-02) puede ser un tercer carril intermedio que cualquiera tome cuando termine algo.

### Qué fases pueden avanzar a la vez
- **Fase 0 + Fase 1 + Fase 3 (carril aplicación):** sí, a la vez.
- **Fase 2 (diseño y CI):** puede avanzar con la 3.
- **Fases 4, 5 y 6:** **no empezar** hasta cerrar lo 🔴 de la Fase 3 (excepto preparar decisiones y diseño).

### Qué requiere que el otro termine primero
| Tarea | Espera a |
|---|---|
| K0-09 (probar el parche) | K0-08 o un entorno de pruebas (K3-02) |
| K3-03 (ordenar reglas de acceso) | K0-09 y decisión N-02 |
| K3-09 (middleware y cliente único) | Idealmente K3-04 (CI) para no romper el login sin darnos cuenta |
| K3-11 (quitar ID fijo y Firebase) | K3-09 |
| K3-15 (lector) | N-03 (misma pieza de código) |
| K3-07 (enlaces rotos) | K1-01 (a dónde va un autor tras registrarse) |
| K3-10 (cuenta única) | K1-01, K3-03, K3-09 |
| K4-* | Fase 3 🔴 + decisiones K1-01, K1-02, K2-02 |

### ⚠️ Tareas que generan conflicto si las hacemos a la vez
| Archivos | Tareas | Recomendación |
|---|---|---|
| `leer.tsx` | N-03, K3-15, K4-03, K4-05 | **Una sola persona** hace N-03 y K3-15 juntas |
| `services/auth.ts`, `lib/supabase*.ts`, `AuthContext`, `middleware` | K3-09, K3-11, K3-10 | Una persona; nadie más toca el login mientras tanto |
| `RegisterForm.tsx`, `auth/callback` | K3-07, K3-10, K1-01 | Después de decidir K1-01 |
| `next.config`, `package.json`, estilos globales | K3-12, K3-13, N-05, N-09 | Hacerlas seguidas, no al mismo tiempo |
| Políticas y permisos en Supabase | K3-03, K3-10 | Una persona; cambios por migración, nunca a mano en el Dashboard |
| `header/*` y menú | K3-07, N-10, K4-01 | K3-07 primero, luego N-10 |

### Qué bloquea el **desarrollo** y qué bloquea solo la **publicación**
| Bloquea el desarrollo (hay que resolver primero) | Bloquea solo la publicación (se puede avanzar sin ella) |
|---|---|
| K0-08 respaldo (para tocar la base) | N-03 XSS (se puede programar lo demás, pero no publicar sin esto) |
| K3-04 CI (recomendado antes de refactorizar login) | K3-09 middleware, K3-06, K3-07, K3-08 |
| K1-01 y N-02 (decisiones) | K0-09 probar el parche |
| K3-09 antes de K3-10 | K3-05 pruebas de humo |

---

## D. ¿Cuándo podemos publicar Kolla?

### Respuesta corta
**No hace falta terminar Kolla 2.0.** Podemos publicar una **primera versión segura ("Kolla 1.0 segura")** al terminar los puntos 🔴 de las Fases 0 y 3. Es lo que ya existe, pero cerrado y probado.

### Qué tendría esa primera versión
Registro y login (correo y Google) · biblioteca con filtros · ficha de historia · lector con progreso · "Mis historias" (crear/editar/borrar historias y capítulos, etiquetas, portada) · editar perfil · páginas informativas · modo claro/oscuro (con el botón de N-10).

### Obligatorio antes de publicar (checklist)
- [ ] **K0-08** Respaldo completo hecho y restauración probada.
- [ ] **N-01** Parche del 12-dic guardado en el repo.
- [ ] **K0-09** Pruebas del parche pasadas (nadie ajeno lee borradores, nadie cambia su rol, nadie sin sesión borra o crea).
- [ ] **N-03** Contenido de capítulos protegido contra código malicioso.
- [ ] **K3-15** Lector con solo capítulos publicados y párrafos correctos.
- [ ] **K3-09** Rutas privadas protegidas con `middleware` (sin sesión → login).
- [ ] **K3-06** `/test-signup` y archivos muertos fuera.
- [ ] **K3-07** Sin enlaces rotos (404) en menú ni registro.
- [ ] **K3-08** Corrector IA oculto.
- [ ] **N-11** Login sin redirecciones a otros sitios.
- [ ] **N-08 / K0-07** Auth revisado (direcciones permitidas, confirmación de correo). *Los requisitos de contraseña ya están; contraseñas filtradas se descartó.*.
- [ ] **K3-04 / K3-05** CI en verde y la prueba "registrarse → crear → publicar → leer" pasa.
- [ ] **N-02 / K1-01** Decididos (mínimo: a dónde va el usuario tras registrarse; si `active` es público).
- [ ] **K3-01** Punto de recuperación creado.

### Qué podemos añadir después (actualizaciones)
Cuenta única completa (K3-10) · ordenar reglas de acceso (K3-03) · cabeceras de seguridad (N-05) · todo lo de Fase 4 (biblioteca personal, proyectos, fichas, admin) · IA, gamificación, narración (Fases 5 y 6) · mejoras visuales profundas.

### Qué impide publicar hoy
1. El lector muestra texto sin limpiar (riesgo de código malicioso).
2. El parche de seguridad nunca se probó y no está guardado en el repo.
3. No hay respaldo completo confirmado.
4. Rutas privadas sin protección y página de prueba pública.
5. Enlaces rotos y una herramienta (IA) que no funciona.
6. Sin CI ni pruebas: no podemos asegurar que un cambio no rompa algo.

> **Nota:** según el historial de git ya hay despliegues en Vercel. Recomendamos **no promocionar ni invitar usuarios nuevos** hasta cumplir el checklist de arriba.

---

## E. Progreso

**Implementado** = existe y se ve en el código/producción. **Probado** = se comprobó que funciona (con evidencia). *Los conteos incluyen las tareas divididas en partes (a/b) al repartirlas entre Roger y Gera.*

| Fase | Tareas | Terminadas | Pendientes | Notas |
|---|---|---|---|---|
| 0 — Auditoría | 11 | 2 (K0-02, K0-03) + 1 parcial (K0-01) | 8 | Falta respaldo completo (K0-08) |
| 1 — Definición | 7 | 0 | 7 | Decisiones sin tomar |
| 2 — Arquitectura | 7 | 0 | 7 | — |
| 3 — Estabilización | 29 | 0 (K3-00 hecha sin probar) | 29 | Fase que decide la publicación |
| 4 — Fundamentales | 13 | 0 | 13 | Congelada |
| 5 — Avanzadas | 6 | 0 | 6 | Congelada |
| 6 — Narración | 6 | 0 | 6 | Congelada |

### Funcionalidades: implementadas vs. probadas
| Funcionalidad | Implementada | Probada | Cómo se probó |
|---|---|---|---|
| Inicio, login y registro (pantallas) | Sí | Solo que cargan | Navegador local |
| Iniciar sesión / registrarse / Google | Sí | ❓ Pendiente | Requiere crear datos |
| Biblioteca y filtros | Sí | ✅ Sí (anónimo) | Navegador local |
| Ficha de historia | Sí | ⚠️ Con fallo (autor "—") | Navegador local |
| Lector | Sí | ⚠️ Funciona, con fallos (párrafos, código sin limpiar) | Navegador local |
| Guardar progreso de lectura | Sí | ❓ Pendiente | Requiere sesión |
| Mis historias / capítulos / etiquetas / portada | Sí | ❓ Pendiente | Requiere sesión y escribir datos |
| Editar perfil | Sí | ❓ Pendiente | Requiere sesión |
| Rutas privadas sin sesión | Sin protección | ❌ Falla | Navegador local |
| Panel de administración | Solo código, sin ruta | ❌ No disponible | `/admin` da 404 |
| Corrector con IA | Solo pantalla | ❌ No funciona | No existe el servicio |
| Parche de seguridad del 12-dic | Aplicado y guardado en el repo (`supabase/migrations`) | ⚠️ Catálogo verificado; pruebas por persona pendientes | Catálogo (17-dic), ver `docs/fases-0-1/F0_informe_gera.md` |
| `tsc` y `lint` | — | ✅ Sin errores | Ejecutado hoy |
| `build` de producción | — | ✅ Compila (17-dic) | `npm run build` local |
| Paleta de modo claro | Sí | ✅ Sí: se ve bien en inicio, biblioteca, ficha, lector, login, registro y perfil | Navegador local, forzando `theme=light` |
| Botón para activar el modo claro | ❌ Casi no existe (solo en `/reset` y en el lector, separados) | ❌ Falla: el usuario no puede cambiarlo desde el sitio | Navegador local |
| Vista móvil real | Sí | ⚠️ Solo ventana angosta | Navegador local |

---

## F. Reparto entre Roger y Gera

El reparto está en la columna **Responsable** de cada tabla de la sección B. Criterios: mitad y mitad, ambos con tareas en **todas las fases** y en **backend, frontend y pruebas**, y cada uno con "carriles" propios para avanzar sin esperar al otro. Las tareas que mezclaban base de datos y pantallas, o que eran muy grandes, se dividieron en **partes a/b** (misma prioridad, dificultad, dependencias y estado que la tarea original).

### Cuántas filas tiene cada uno
| Fase | Roger | Gera |
|---|---|---|
| 0 — Auditoría | 5 | 6 |
| 1 — Definición | 4 | 3 |
| 2 — Arquitectura | 3 | 4 |
| 3 — Estabilización | 14 | 15 |
| 4 — Fundamentales | 7 | 6 |
| 5 — Avanzadas e IA | 3 | 3 |
| 6 — Narración | 3 | 3 |
| **Total** | **39** | **40** |

*K0-02 y K0-03 ya estaban hechas; se asignaron una a cada uno solo para que el conteo cuadre (sin ellas: Roger 38, Gera 39).*

### Qué lleva cada uno
| | Roger | Gera |
|---|---|---|
| **Base de datos / servidor** | Respaldo completo (K0-08), pruebas de escritura del parche (K0-09b), reglas de escritura (K3-03b), autor seguro (N-06a), limpieza de contenido (N-04), subida de portadas (K3-14), parches de fase 4–6 de proyectos, fichas, admin, IA y audio (K4-06…K4-11a, K5-01a, K6-02a/03a) | Parche en el repo y esquema (N-01, K3-02), Auth en el Dashboard (K0-07, N-08), reglas de lectura (K3-03a), roles (K3-10a), modelo de migraciones (K2-05), biblioteca personal y progreso (K4-03, K4-04) |
| **Frontend** | Cliente único + `middleware` (K3-09), enlaces rotos (K3-07), Firebase/ID fijo (K3-11), registro sin rol (K3-10b), tokens de diseño (K2-03), lote público (K4-02a), proyectos/fichas (K4-06…) | Lector y XSS (N-03, K3-15), selector de tema (N-10), `/test-signup`, corrector IA y README (K3-06, K3-08, K3-16), cabeceras (N-05), autor en la ficha (N-06b), navegación (K2-04, K4-01), lote escritor/lector (K4-02b), personalización (K4-05) |
| **Pruebas** | Pruebas de escritura (K0-09b), CI (K3-04, K2-06a), flujo del autor (K3-05a), `npm audit` y errores 406 (N-09, N-07) | Pruebas de lectura (K0-09a), línea base técnica y rendimiento (K0-01, K0-06), estrategia de pruebas (K2-06b), flujo del lector y enlaces (K3-05b) |

### Dependencias cruzadas que no se pudieron evitar
Son los puntos donde uno necesita algo del otro. Conviene resolverlas pronto o acordar el "contrato" (qué entrega y cuándo).

| # | Quien espera | Espera a | Por qué no se evita |
|---|---|---|---|
| 1 | Gera: K2-04, K3-10a | Roger: K1-01 (cuenta única) | Es una decisión de producto: se toma entre los dos en la primera reunión |
| 2 | Roger: K2-02 | Gera: K1-04 (reglas de publicación) | Igual: el modelo de datos depende de esa decisión |
| 3 | Roger: K3-03b, K4-06, K4-09 | Gera: N-02 y K3-03a (reglas de lectura) | Las reglas de lectura y escritura de capítulos son la misma pieza |
| 4 | Gera: K3-03a / Roger: K3-03b | K0-09 (partes a y b) | Cada parte necesita las pruebas de la otra para confirmar que no rompe nada |
| 5 | Roger: K3-10b | Gera: K3-10a | La pantalla de registro sin rol necesita primero el cambio en la base |
| 6 | Gera: K3-10a | Roger: K3-09 | El orden de roles debe coincidir con el cliente único de login |
| 7 | Gera: N-06b | Roger: N-06a | La pantalla necesita primero la consulta segura del autor |
| 8 | Gera: K3-05b, K3-12, K3-13 | Roger: K3-04 y K3-05a | El CI y la prueba del flujo del autor protegen esos cambios |
| 9 | Roger: K0-05 | Gera: K0-01 | La revisión visual parte de la línea base técnica (casi terminada) |
| 10 | Gera: K4-01 | Roger: K3-10b | La navegación nueva depende de la cuenta única |
| 11 | Roger: K4-02a / Gera: K4-02b, K4-05 | K2-03 (Roger) y K3-12 (Gera) | Los lotes de diseño usan los tokens de uno y la configuración del otro |
| 12 | Gera: K4-11b, K5-01b, K6-02b, K6-03b | Roger: K4-11a, K5-01a, K6-02a, K6-03a | La pantalla necesita el servicio de la parte a |
| 13 | Roger: K5-04 | Gera: K4-04 (biblioteca personal) | Las recomendaciones usan los estantes |
| 14 | Gera: K5-03 | Roger: K4-02a | Las estanterías usan el diseño aplicado |
| 15 | Roger: K4-09, K4-06 / Gera: K4-03, K4-04 | K3-03 (ambas partes) | Todas necesitan las reglas de acceso ya ordenadas |

**Se resuelven fácil:** 1 y 2 (una reunión), 12 (acordar el contrato antes de empezar).
**Los que más pueden frenar:** 3, 4 y 8, porque están dentro de la Fase 3, que decide la publicación.

### Reglas para no pisarnos
- Una rama por tarea (`feature/K3-09-middleware`), PR pequeño, el otro revisa.
- Archivos compartidos, avisar antes de tocar: `leer.tsx` (solo Gera), `services/auth.ts`, `lib/supabase*.ts`, `middleware` (solo Roger), `next.config` y `package.json` (Gera, y N-09 de Roger solo al final), `header/*` (K3-07 de Roger primero, luego N-10 de Gera).
- **Nada se cambia a mano en Supabase:** todo por archivo de migración en el repo y con respaldo previo.
- Al terminar una tarea: cambiar su *Estado* aquí y anotar cómo se probó.
- Hacer un commit por tarea, sin agrupar tareas diferentes en un mismo commit. Si una tarea requiere varios avances, sus commits deben identificarla claramente.

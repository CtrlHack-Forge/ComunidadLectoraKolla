# 🌐 Kolla — Comunidad Lectora

Plataforma web para **leer, escribir y compartir historias**. Producción: <https://kolla-beryl.vercel.app>

> “Menos drama, más commits.”

---

## 📝 Reglas del proyecto: informes de tareas

- Si se hacen informes de las tareas, va **un solo informe por miembro y por fase**: dos por fase en total, uno de Roger y uno de Gera.
- No se crea un archivo por tarea: todas las tareas de la fase van juntas en el informe de cada uno.

## 🔒 Otras reglas del proyecto

- **Nada se cambia a mano en Supabase:** todo cambio de base entra por un archivo en `supabase/migrations/`, con su reversión y con respaldo previo (ver `supabase/README.md`).
- Las pruebas que escriben datos o prueban permisos **nunca** se corren contra producción.
- **Un commit por tarea.** El trabajo va en una rama aparte y se une a `develov`; `main` es lo que se publica.

---

## 🚀 Stack

| Parte | Tecnología |
|---|---|
| Web | **Next.js 15** (App Router, carpeta `src/`, Turbopack) · **React 19** · **TypeScript** |
| Estilos | **Tailwind CSS 4** + CSS por módulo (`.css` / `.module.css`) · paleta *Terracota Editorial* con modo claro y oscuro |
| Base de datos y login | **Supabase** (PostgreSQL con reglas de acceso RLS, Auth con correo y Google) |
| Imágenes | Cloudinary (portadas) |
| Publicación | Vercel (se publica desde `main`) |
| Calidad | ESLint + `tsc` |

## 📦 Requisitos

- Node.js **20** o más reciente · npm **10** o más reciente · Git
- Un archivo `.env.local` con las claves públicas de Supabase (pídelo al equipo; **nunca** se sube al repo):

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

## 🧰 Comandos

```bash
npm install       # instalar dependencias
npm run dev       # desarrollo en http://localhost:3000
npm run build     # compilar para producción
npm start         # servir la versión compilada
npm run lint      # revisar estilo de código
npx tsc --noEmit  # revisar tipos
```

---

## 🗂️ Estructura

```text
src/
  app/          rutas de Next.js: cada carpeta es una dirección (/biblioteca, /login…)
  modules/      el código de cada parte de Kolla
    biblioteca/   biblioteca, ficha de la historia y lector
    escritura/    mis historias, capítulos y editor
    log_in/  registro/  reset/  perfiles/   cuenta y perfil
    landing/  community/  404_not_found/    páginas informativas
    admin/        panel de administración (todavía sin ruta)
  components/   piezas compartidas (header, footer, ui)
  context/      sesión del usuario (AuthContext)
  lib/          utilidades y conexión a Supabase / Cloudinary
  services/     login con Google
supabase/       migraciones, reversiones y pruebas de la base
docs/           planes, decisiones y diseño
public/         logos
```

La forma de ordenar el código a futuro (dominios, reglas) está en [`docs/fase-2/K2-01_guia_de_arquitectura.md`](docs/fase-2/K2-01_guia_de_arquitectura.md).

### Rutas principales

| Ruta | Qué es |
|---|---|
| `/` | Inicio |
| `/login` · `/register` · `/reset` | Entrar, registrarse, recuperar contraseña |
| `/biblioteca` | Historias publicadas, con filtros |
| `/biblioteca/ver-info/[id]` | Ficha de una historia |
| `/biblioteca/leer?storyId=…` | Lector |
| `/escritura/mis-historias` | Historias del autor |
| `/escritura/capitulos/[id]` | Capítulos de una historia (crear, editar) |
| `/perfil` | Editar perfil |
| `/acerca-de` · `/ayuda` · `/privacidad` · `/terminos-condiciones` · `/community/*` | Páginas informativas |

---

## 📚 Documentación

| Documento | Para qué |
|---|---|
| [`docs/KOLLA_PLAN_DE_TRABAJO.md`](docs/KOLLA_PLAN_DE_TRABAJO.md) | Tareas, quién hace qué y en qué estado están |
| `KOLLA_2.0_MASTER_PLAN.md` (rama `docs-kolla-2`) | Plan Maestro de Kolla 2.0 |
| [`docs/fases-0-1/`](docs/fases-0-1/) | Informes y decisiones de las fases 0 y 1 |
| [`docs/fase-2/`](docs/fase-2/) | Guías: migraciones y entornos, pruebas, arquitectura |
| [`docs/diseno/`](docs/diseno/) | Identidad visual, paleta y hoja del sistema visual |
| [`supabase/README.md`](supabase/README.md) | Cómo se versionan los cambios de la base |

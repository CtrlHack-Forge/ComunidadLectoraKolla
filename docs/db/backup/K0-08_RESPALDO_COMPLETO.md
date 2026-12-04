# K0-08 — Respaldo completo de PostgreSQL y verificación de restauración

- Fecha: 2026-11-18 · Proyecto: `qiolmvlqilnxqrbrkzux` ("Kolla", us-east-1, PostgreSQL 17.6, **plan Free**).
- Estado: **PROCEDIMIENTO PREPARADO. El respaldo completo NO existe todavía.** Requiere acción de la persona propietaria (§4).
- Nada de lo que aquí se describe modifica la base de producción (`pg_dump` y las consultas son de solo lectura).

## 0. Actualización v2 (2026-11-18) — hallazgos verificados antes de ejecutar nada

**0.1 ¿Hay herramientas de PostgreSQL en el equipo, aunque no estén en el PATH?** → **No.** Comprobado por: búsqueda de `pg_dump.exe`, `pg_restore.exe`, `psql.exe`, `supabase.exe` y `docker.exe` en `C:\Program Files`, `C:\Program Files (x86)`, `C:\ProgramData`, `AppData\Local\Programs`, `AppData\Local\Microsoft\WinGet` y `AppData\Roaming` (0 resultados); registro de programas instalados (445 entradas; solo coinciden **XAMPP** —MySQL/MariaDB, no PostgreSQL— y *MySQL Connector*); carpetas habituales (`pgAdmin 4`, `DBeaver`, `PostgreSQL`, `Docker`, `scoop`: no existen); `D:\instaladores`, Descargas y Escritorio (sin instaladores de PostgreSQL/Docker). WSL está habilitado **sin ninguna distribución instalada**. *No se rastreó la totalidad de `D:\` (la búsqueda recursiva completa era demasiado lenta); el registro de programas y las rutas habituales hacen improbable que exista una copia suelta.*

**0.2 Alternativa oficial y ligera (sin instalador, sin servicio, sin registro):** el **zip oficial de binarios de PostgreSQL** que EDB publica y enlaza desde postgresql.org ("Advanced users can also download a zip archive of the binaries, without the installer"):
- Archivo: `postgresql-17.12-1-windows-x64-binaries.zip` — URL: https://get.enterprisedb.com/postgresql/postgresql-17.12-1-windows-x64-binaries.zip (enlazada desde https://www.enterprisedb.com/download-postgresql-binaries).
- **Tamaño de descarga verificado por cabecera HTTP (HEAD, sin descargar): 386.263.884 bytes ≈ 368 MiB.**
- Versión 17.12 ≥ servidor 17.6 (mismo major 17: válido para volcar y restaurar).
- Contiene los mismos binarios que el instalador (servidor, `pg_dump`, `pg_restore`, `psql`, `initdb`, `pg_ctl`, y probablemente pgAdmin 4 — **contenido exacto sin verificar**, porque no se descargó).
- Cómo se usa sin "instalar": se descomprime en una carpeta (p. ej. `D:\tools\pgsql`), se ejecutan los `.exe` por ruta, y al terminar se borra la carpeta. **No modifica el PATH del sistema, no crea servicios, no toca el registro.**
- Espacio en disco: descarga ≈ **0,37 GB**; descomprimido **≈ 1 GB (ESTIMACIÓN no verificada**; la parte pesada suele ser pgAdmin, que no hace falta); si se extraen solo `bin`, `lib` y `share` serían del orden de unos pocos cientos de MB (estimación). La base de prueba restaurada ocuparía < 100 MB (la base real pesa ≈ 13 MB). `D:` tiene ≈ 435 GB libres (verificado).
- Descartadas: el instalador oficial (instala servidor + servicio + pgAdmin en el sistema), `winget install` (igual que el instalador), Docker/Supabase CLI (no están y requieren Docker), y paquetes de terceros (no oficiales).
- El "servidor" del zip **no hace falta para el respaldo**; solo se usaría, en modo portátil y temporal, para la prueba de restauración (§5). Si prefieres no levantar ningún servidor, el respaldo (§4.3) se puede hacer igualmente y la prueba de restauración se limita a `pg_restore --list` (verifica el contenido del archivo, pero **no** que cargue; nivel de garantía menor).

**0.3 Conectividad hacia Supabase (comprobada sin credenciales):**
- La conexión **directa** (`db.qiolmvlqilnxqrbrkzux.supabase.co`) **solo tiene dirección IPv6**, y este equipo **no tiene IPv6** → la conexión directa **no funcionará**. Hay que usar el **Session pooler** (IPv4).
- `aws-0-us-east-1.pooler.supabase.com` y `aws-1-us-east-1.pooler.supabase.com` resuelven a IPv4 y el puerto **5432 acepta TCP** (comprobado contra `aws-1`; apretón de manos, sin autenticar). **Cuál de los dos aloja el proyecto Kolla solo lo dice el Dashboard** (Connect → Session pooler). El usuario es `postgres.qiolmvlqilnxqrbrkzux`.
- **No se probó el inicio de sesión** (requiere la contraseña, que no uso). El script nuevo tiene un modo `-ConnectOnly` para comprobarlo sin crear archivos.

**0.4 Qué puede respaldar realmente `pg_dump` con el usuario `postgres` del pooler (verificado con consultas de solo lectura sobre privilegios):**

| Aspecto | Resultado |
|---|---|
| Rol efectivo | `postgres` (`BYPASSRLS = true`; miembro de `pg_read_all_data`, `anon`, `authenticated`, `service_role`, `authenticator`…) |
| Esquema `auth` | 27 relaciones, 1 secuencia, 9 tipos enum, 16 tablas con RLS; **0 relaciones sin SELECT** para `postgres`; `SELECT` sobre `auth.users` y `auth.identities` = **sí**; USAGE sobre el esquema = sí → **`auth.users` (con hashes) es respaldable** |
| Esquema `public` | 15 relaciones (14 tablas + 1 vista), **0 sin SELECT**; incluye RLS/políticas, funciones, triggers, GRANT |
| Esquema `storage` | 10 relaciones, **0 sin SELECT** (hoy vacío) |
| RLS al volcar | No estorba (`BYPASSRLS`) |
| Permisos (`GRANT`/`ACL`) | **Incluidos** (no se usa `--no-privileges`) |
| Extensiones | `pg_dump -n …` no vuelca `CREATE EXTENSION`; se guarda `\dx` aparte (script). Instaladas: plpgsql, pg_stat_statements, uuid-ossp, pgcrypto, supabase_vault 0.3.1, pg_graphql 1.5.11 |
| Funciones del esquema `auth`/`storage` | 28 (se vuelcan con su esquema) |
| **No se puede respaldar por `pg_dump`** | roles del clúster y sus contraseñas (se documentan en `docs/db/04_privileges.md`), secretos del proyecto (JWT, claves), configuración de Auth, Edge Functions |

> **Límite honesto:** estos son privilegios *consultados por catálogo*; `pg_dump` real **no se ha ejecutado**. Pueden aparecer errores no previstos (p. ej. objetos que `postgres` no pueda leer).

**0.5 Cambios en los scripts (solo los necesarios):**

| Script | Cambio | Motivo |
|---|---|---|
| `backup-kolla.ps1` | Parámetro `-PgBin "D:\tools\postgresql-17.12\bin"` | Usar las herramientas del zip **sin tocar el PATH** del sistema (solo el proceso) |
| `backup-kolla.ps1` | Parámetro `-ConnectOnly` + consulta de comprobación | Verificar conexión y permisos **sin crear ningún archivo** (consulta de solo lectura ya validada contra la base real: usuario `postgres`, `bypass_rls=true`, `puede_leer_auth_users=true`, 6 usuarios, 11 historias, 0 relaciones sin SELECT) |
| `backup-kolla.ps1` | Rechaza el host `db.*.supabase.co` | Es solo IPv6; evita un fallo confuso |
| `backup-kolla.ps1` | Muestra la ruta, versión y **firma digital** de `pg_dump.exe` | Comprobar que el binario descargado es el esperado |
| `backup-kolla.ps1` | `psql -X` | No leer archivos `psqlrc` del usuario |
| `verify-restore.ps1` | Parámetros `-PgBin` y **`-TempServer`** | Restauración en un servidor **portátil y temporal** (127.0.0.1, puerto 55433, contraseña aleatoria solo en memoria, se detiene y se borra al final con confirmación) |
| `verify-restore.ps1` | Se comparan huellas con la huella de producción **tomada en el momento del respaldo** | Evita falsos negativos por actividad de la app |
| Ambos | Sin contraseñas en texto plano: entrada oculta (`SecureString`), `PGPASSWORD` solo en el proceso y se elimina en `finally`; el único archivo temporal (`initdb --pwfile`) se borra al instante | Requisito de seguridad |
| Ambos | Codificación UTF-8 con BOM y análisis sintáctico: **0 errores** (no ejecutados) | PowerShell 5.1 |

---

## 0.6 Actualización v3 (2026-11-18) — herramientas descargadas y verificadas (autorizado por el propietario)

| Comprobación | Resultado |
|---|---|
| Origen | Enlace "Binaries from installer, Version 17.12, Windows x86-64" de https://www.enterprisedb.com/download-postgresql-binaries (enlazada desde postgresql.org/download/windows) → `get.enterprisedb.com`; certificado TLS válido para ese host |
| Archivo | `postgresql-17.12-1-windows-x64-binaries.zip`, 386.263.884 B |
| SHA-256 calculado | `a2cd8a774389347b70be7748ac4a37ef43cb6ee539c5fc3e85ae264b15e4a04c` = **el publicado por EDB** (`.sha256`); MD5 `8bee5128…350d30` también coincide |
| Inspección previa | 22.221 entradas; raíz única `pgsql/`; 0 rutas absolutas o con `..`; 961 MB descomprimido (pgAdmin 4 = 779 MB) |
| Extracción | `D:\tools\postgresql-17.12\` con `bin`, `lib`, `share` y licencias (1.574 archivos, **136,7 MB**). No se extrajo pgAdmin, `doc`, `include` ni StackBuilder. El zip se conserva |
| Firma digital | `Valid`, CN = EnterpriseDB Corporation, en `pg_dump`, `pg_restore`, `psql`, `pg_dumpall`, `initdb`, `pg_ctl`, `postgres` |
| Funcionamiento | `pg_dump`, `pg_restore`, `psql`, `initdb`, `pg_ctl`, `postgres` → **17.12** (solo `--version`; código 0) |
| Sistema | 0 servicios de PostgreSQL; `D:\tools` no está en el PATH; registro y archivos preexistentes sin tocar |
| Conexión a Supabase / respaldo / restauración | **No realizados** |

Ruta para los scripts: `-PgBin "D:\tools\postgresql-17.12\bin"`.
*Nota:* el SHA-256 lo publica EDB en el mismo servidor que el zip (prueba de integridad, no de procedencia independiente); la procedencia se apoya en la firma digital válida de los ejecutables.

---

## 0.7 Corrección v4 (2026-11-18) — error al ejecutar `backup-kolla.ps1 -ConnectOnly`

**Síntoma (reportado por el propietario):**
```
psql: precaución: se ignoró argumento extra «postgres» en línea de órdenes
psql: error: no se pudo traducir el nombre «--port» a una dirección: Name or service not known
```
**Causa raíz (reproducida localmente, sin Supabase):** el script armaba los argumentos como `@('--host',$dbHost,'--port','5432','--username',$dbUser,'--dbname','postgres')`. **PowerShell 5.1 elimina los argumentos vacíos** al llamar a un `.exe`. Con host **y** usuario vacíos, `psql` recibía `--host --port 5432 --username --dbname postgres`: tomaba `--port` como nombre de host y `postgres` quedaba como argumento sobrante. Con host y usuario vacíos el mensaje es idéntico al reportado (probado; otras combinaciones dan mensajes distintos). Es decir, **al ejecutar, el script no recibió host ni usuario**.
*(Por qué estaban vacíos no se puede saber desde aquí: lo más probable es que se pulsó Enter sin pegar el valor, o que el script se lanzó en una ventana que no permite escribir —p. ej. desde un comando que redirige la entrada—. El script v4 detecta ambos casos y se detiene con un mensaje claro antes de intentar conectar.)*

**Otros defectos del mismo tipo hallados y corregidos al revisar todas las llamadas (`psql`, `pg_dump`, `pg_restore`, `initdb`, `pg_ctl`):**
1. Todas las llamadas usaban la misma construcción (`@conn` / `@c`) → mismo riesgo. *Corregido.*
2. `pg_restore --verbose *> log` con `$ErrorActionPreference='Stop'`: lo que un `.exe` escribe por stderr **lanza una excepción terminante** en PowerShell 5.1 (reproducido). Habría abortado la restauración en la primera línea de `--verbose`. *Corregido.*
3. El operador `>`/`*>` de PowerShell 5.1 escribe **UTF-16**; las huellas y el inventario habrían quedado en una codificación incómoda. *Corregido: se usa `psql -o`, `pg_restore --list --file=` y `Out-File -Encoding utf8`.*
4. Comprobaciones de código de salida ausentes o mal ubicadas tras `Remove-Item`/`Out-Null`. *Corregido.*

**Cambios (solo los necesarios):**

| Archivo | Cambio |
|---|---|
| `kolla-pg-helpers.ps1` (**nuevo**) | Funciones compartidas: `New-PgConnArgs` (forma `--opcion=valor`, rechaza valores vacíos), `Invoke-Pg` (rechaza argumentos vacíos, trabaja con `ErrorActionPreference='Continue'`, devuelve `ExitCode`/`Output`, log UTF-8), `Read-RequiredText`, `Test-PgHostName`, `Test-PgUserName`, `ConvertTo-CleanInput` |
| `backup-kolla.ps1` | Usa los helpers; parámetros opcionales `-DbHost` y `-DbUser` (datos **no** secretos); valida host/usuario (formato, no vacío, no `db.*.supabase.co`); **exige ventana interactiva**; rechaza contraseña vacía; muestra un **resumen no secreto** antes de conectar (`host=… puerto=… usuario=… contraseña=(oculta, N caracteres)`); `psql -X` primero; salidas con `-o`/`--file=` |
| `verify-restore.ps1` | Usa los helpers; mismas protecciones; `pg_restore --verbose` registrado en log UTF-8 sin excepciones; comprueba el código de salida de cada paso |

**Pruebas locales realizadas (sin conectar a Supabase; hosts falsos `.invalid`, puerto cerrado y un servidor TCP falso local):**

| Prueba | Resultado |
|---|---|
| Reproducir el error original (host/usuario vacíos) | **Reproducido** con el mensaje exacto |
| Validación de entradas y construcción de argumentos (22 comprobaciones) | **22/22 OK** |
| `psql`, `pg_dump` (completo y esquema), `pg_restore` (`--dbname`, `--list --file`) con los binarios reales 17.12: ¿aceptan todas las opciones? | Sí: el único fallo es de conexión/archivo inexistente, nunca "opción no reconocida" ni "argumento extra" |
| Cadena SQL multilínea con comillas simples pasada a `-c` | Llega íntegra (1 argumento, con saltos de línea) |
| Guardas de los scripts completos (ventana no interactiva, sin contraseña, host directo IPv6, host mal formado, host no local, dump inexistente) | Todas se detienen con mensaje claro **antes** de conectar; no se creó ningún archivo ni servidor |
| **Contraseña** (valor de mentira `CANARY-…` en `PGPASSWORD`): salidas capturadas, logs, mensajes de error, transcripción de PowerShell, historial (`Get-History` y PSReadLine), archivos creados | **No aparece en ninguna** |
| Línea de comandos de un `psql` **en ejecución** (retenido por un servidor TCP falso en 127.0.0.1) | `psql.exe -X --host=127.0.0.1 --port=55999 --username=postgres.test --dbname=postgres -c SELECT 1` — **sin contraseña** |
| `PGPASSWORD` tras cada ejecución | Eliminada (no queda en el entorno del proceso, usuario ni máquina) |

**Límites de estas pruebas (honestidad):** no se probó el inicio de sesión real ni el mensaje exacto de error de Supabase ante una contraseña incorrecta (psql no imprime la contraseña, pero eso no se ha observado contra un servidor real); no se probó la lectura interactiva con `Read-Host` (la ventana de pruebas no es interactiva), solo las protecciones que la rodean; no se levantó el servidor temporal de `verify-restore.ps1` ni se ejecutó ningún respaldo/restauración.

**Comando para reintentar** (en una ventana de PowerShell **normal**, p. ej. Windows Terminal; no desde un comando que redirija la entrada):
```powershell
cd D:\VEXORA\FOREGE\ComunidadLectoraKolla\docs\db\backup
.\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly
```
Pedirá host, usuario y contraseña. Antes de conectar mostrará el resumen no secreto; **comprueba que host y usuario no salgan vacíos**. Alternativa: pasar host y usuario como parámetros (no son secretos):
```powershell
.\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly -DbHost "<host-del-pooler>" -DbUser "postgres.<ref>"
```
Si Windows bloquea el script por la política de ejecución, usa: `powershell -ExecutionPolicy Bypass -File .\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly`.

---

## 1. Qué cubre y qué no cubre el respaldo actual

Respaldo existente: `D:\VEXORA\FOREGE\backups\kolla-supabase-2026-11-18\data.json` (39.658 B, SHA-256 `21ea42d038f33581685fbfed6402ff2242be73b8a2e88f0e49ee508d7e180560`).

| Componente | ¿Cubierto por el JSON? | ¿Cubierto en otro sitio? | Falta |
|---|---|---|---|
| Datos de las 7 tablas `public` con filas (tags, stories, chapters, profiles, story_tags, reading_progress, writing_progress) | **Sí** (verificado contra la BD: conteos y 19.325 caracteres de capítulos) | — | Nada (no se repite) |
| Tablas `public` vacías (7: chapter_drafts, notifications, pending_reads, reading_lists, reading_list_items, suggestions, suggestion_applies) | n/a (0 filas) | Estructura en `docs/db/01_schema.md` | Nada de datos |
| `profiles.password_hash` | Excluido a propósito | 0 filas lo tienen (verificado) | Nada |
| Estructura (DDL) de `public`: tablas, FK, índices, políticas, funciones, triggers, vista, GRANT | No | **Documentada** en `docs/db/` (texto original, no ejecutable de forma directa) | DDL **ejecutable** generado por la propia BD (`pg_dump`) |
| **`auth.users`** (6 usuarios, **con hashes de contraseña**), `auth.identities` (7), sesiones (4) y tokens de refresco (9) | **No** | No | **Todo** el esquema `auth` |
| Storage de Supabase | n/a | 0 buckets, 0 objetos (verificado) | Nada |
| Vault de Supabase | n/a | 0 secretos (verificado) | Nada |
| Roles y extensiones | No | Documentados en `docs/db/04_privileges.md` y `01_schema.md` | Copia por `\dx` (script) |
| Secretos de proyecto (JWT secret, claves API, contraseña de BD), configuración de Auth (proveedor Google, redirect URLs), plantillas de email, Edge Functions | No | No | **No forman parte de un dump de BD**; se anotan por separado en el Dashboard (K0-07) |

**Conclusión:** el JSON protege el *contenido* (historias, capítulos, etc.), pero **no permite recuperar las cuentas**: sin `auth.users` se perderían contraseñas, vínculos con Google y, sobre todo, los **UUID de usuario** de los que dependen `profiles`, `stories` y el progreso. Lo que falta es, esencialmente, **el esquema `auth` completo y un DDL ejecutable**.

## 2. Opciones evaluadas para completar el respaldo

| # | Opción | ¿Viable aquí? | Veredicto |
|---|---|---|---|
| A | **Dashboard → Database → Backups** (copias diarias descargables) | El plan de la organización es **Free**. Según la documentación de Supabase que conozco, los respaldos diarios y PITR solo existen en planes de pago (Pro o superior). **Confírmalo tú en el Dashboard**: si la pantalla no muestra copias, esta vía no existe. | No fiable en Free |
| B | **`pg_dump` desde tu PC** contra el *Session pooler* | Requiere cliente PostgreSQL 17 (`pg_dump`, `psql`, `pg_restore`) y la **contraseña de la base**. En esta máquina **no están** (ni en el PATH ni en otras rutas; ver §0.1). Se obtienen **sin instalador** con el zip oficial de binarios (§0.2). | **Recomendada (v2: con el zip, sin instalar)** |
| C | Supabase CLI `supabase db dump` | Requiere CLI + **Docker** (no instalados). Equivale a B pero con más piezas. | Descartada por costo |
| D | Extraer `auth.users` por SQL con la herramienta MCP | Técnicamente posible, pero implicaría **traer hashes de contraseña y datos personales a esta conversación**; el JSON resultante tampoco restaura el esquema, índices ni triggers de `auth`. | **No recomendada / no hecha** |
| E | Rama (branch) de Supabase como copia | No hay ramas; es una función de pago y no es un respaldo independiente. | Descartada |
| F | Copiar a un proyecto Supabase nuevo | El plan Free admite 2 proyectos activos; ya hay 2 activos (`check` y `Kolla`). Obligaría a pausar otro. | Descartada |

**Por qué B:** es el método estándar, no modifica nada, genera un archivo restaurable y verificable, y se ejecuta con una contraseña que **solo tú** manejas.

**Por qué no lo hice yo:** necesito (1) instalar software en tu máquina (no autorizado) y (2) la contraseña de la base de datos (no debo pedirla ni usarla). Por eso queda preparado el procedimiento.

## 3. Hechos comprobados hoy (solo lectura) que respaldan el procedimiento

- Tamaño de la base: ≈ 13 MB. El dump será pequeño (decenas de KB a pocos MB).
- Esquema `auth`: 6 usuarios · 7 identidades · 4 sesiones · 9 refresh tokens · 0 factores MFA. `vault.secrets`: 0.
- No hay ramas de Supabase (`list_branches` → vacío).
- Plan de la organización: `free`.

## 4. Pasos para la persona propietaria (en orden)

### 4.1 Antes de empezar (5 min)
1. En el Dashboard de Supabase, abre el proyecto **Kolla** → **Database → Backups**. Anota si aparecen copias diarias (¿sí/no?). Si hay alguna, descárgala **también** (es un respaldo adicional, no sustituye al de abajo).
2. **Project Settings → Database → Database password**: si no recuerdas la contraseña, usa **Reset database password**. *Esto cambia la contraseña de conexión directa; si tu app o algún servicio la usa, hay que actualizarla.* La app Next.js usa la URL y la clave anónima de la API, **no** esta contraseña (verificado en el código: solo `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`), por lo que no debería afectarla. *(Solo se revisó el código y los **nombres** de variables de `.env.local`; las variables configuradas en Vercel no se han revisado — compruébalo antes de resetear la contraseña.)*
3. Botón **Connect** (arriba) → pestaña **Session pooler** → copia el **host** (p. ej. `aws-0-us-east-1.pooler.supabase.com`) y el **usuario** (`postgres.qiolmvlqilnxqrbrkzux`). El *Session pooler* usa IPv4; la conexión directa en el plan Free suele ser solo IPv6 y puede fallar.

### 4.2 Obtener las herramientas (requiere TU aprobación; **no se ha descargado nada**) — *versión v2: zip oficial, sin instalador*
1. Descarga `postgresql-17.12-1-windows-x64-binaries.zip` (≈ 368 MiB) desde la URL de §0.2. Guárdalo en `D:\tools\` (u otra carpeta fuera del repo).
2. Calcula su SHA-256 (`Get-FileHash`) y **anótalo**: EDB no publica una suma en la página; sirve para dejar constancia de lo que se usó.
3. Extráelo (`tar -xf` o `Expand-Archive`) en `D:\tools\`. Debería crearse `D:\tools\postgresql-17.12\bin\pg_dump.exe` *(estructura sin verificar)*. Opcional para ahorrar espacio: extraer solo `pgsql\bin`, `pgsql\lib` y `pgsql\share`.
4. No toques el PATH. Los scripts reciben `-PgBin "D:\tools\postgresql-17.12\bin"`.
5. Al terminar todo: borra `D:\tools\pgsql` (y el zip si quieres).

### 4.3 Hacer el respaldo
```powershell
cd D:\VEXORA\FOREGE\ComunidadLectoraKolla\docs\db\backup
# Paso A — solo comprobar conexión y permisos (NO crea archivos):
.\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly
# Paso B — si el paso A salió bien, el respaldo real:
.\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin"
```
El script pide: carpeta de salida (**fuera del repo**), host, usuario y contraseña (oculta; no se guarda). Genera, en esa carpeta:

| Archivo | Contenido |
|---|---|
| `kolla_full_<fecha>.dump` | Dump completo restaurable: esquemas `public`, `auth`, `storage` (con GRANT, políticas, funciones, triggers) |
| `schema_public_<fecha>.sql` | DDL legible de `public` |
| `extensions_<fecha>.txt` | Extensiones instaladas |
| `fingerprint_produccion_<fecha>.txt` | Huella de producción en el momento del respaldo |
| `kolla_full_<fecha>.toc.txt` | Inventario del dump |
| `SHA256SUMS.txt` | Sumas de verificación |

Si `pg_dump` da un error de **permisos sobre el esquema `auth`**, **no sigas**: copia el mensaje (sin la contraseña) y me lo pasas. *(HIPÓTESIS: el usuario `postgres` del pooler puede volcar `auth`; no está comprobado.)*

> **Seguridad:** el `.dump` contiene hashes de contraseña y correos reales. Guárdalo fuera del repo (`.gitignore` ya excluye `.env*`, pero **no** esta carpeta), preferiblemente cifrado (BitLocker/7-Zip con contraseña) y con una copia en un segundo medio. **No me envíes el `.dump`**; solo comparte el resumen del script.

## 5. Cómo verificar la restauración sin afectar producción

Principio: restaurar **solo en tu PostgreSQL local** (localhost), en una base nueva `kolla_restore_test`, y comparar *huellas* contra producción.

```powershell
.\verify-restore.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -DumpFile "D:\...\kolla_full_<fecha>.dump" -TempServer
```
Garantías del script: **rechaza cualquier host que no sea localhost** (nunca usa credenciales de producción); con `-TempServer` crea un servidor portátil en `%TEMP%\kolla_pg_restore_test`, solo en `127.0.0.1:55433`, con contraseña aleatoria en memoria, y al terminar lo detiene y pide confirmación para borrar la carpeta de datos; crea una base nueva (si existe, pide confirmación escrita antes de borrarla); registra todos los errores de `pg_restore` en un log.

**Errores esperables** (no invalidan la prueba si las huellas coinciden): objetos que dependen de roles/extensiones propios de Supabase (`supabase_vault`, `pg_graphql`, `supabase_admin`, etc.).
**Errores que sí invalidan:** fallos al crear tablas de `public`/`auth` o al cargar sus datos.

### 5.1 Huellas de producción (calculadas hoy, solo lectura)

Obtenidas con `fingerprint.sql` fijando `TimeZone=UTC`, `DateStyle='ISO, MDY'`, `extra_float_digits=1`. Hash = `md5` del texto de todas las filas ordenado; **no revela datos**. `auth.*` solo hashea los IDs.

| Objeto | Filas | md5 |
|---|---|---|
| chapter_drafts | 0 | `d41d8cd98f00b204e9800998ecf8427e` (vacío) |
| chapters | 11 | `447a2b3ef4d4dd9de9c58c4627d16d9c` |
| notifications | 0 | `d41d8cd98f00b204e9800998ecf8427e` |
| pending_reads | 0 | `d41d8cd98f00b204e9800998ecf8427e` |
| profiles | 8 | `473c48ac7d3ed85ad929d2b1890bc39a` |
| reading_list_items | 0 | `d41d8cd98f00b204e9800998ecf8427e` |
| reading_lists | 0 | `d41d8cd98f00b204e9800998ecf8427e` |
| reading_progress | 5 | `5ac47588035e0f43c167e4926054f211` |
| stories | 11 | `941178872992e86fee51e97f4071b058` |
| story_tags | 11 | `eadb2471f2f5ce0738d3df558a9403b8` |
| suggestion_applies | 0 | `d41d8cd98f00b204e9800998ecf8427e` |
| suggestions | 0 | `d41d8cd98f00b204e9800998ecf8427e` |
| tags | 26 | `98560b61167f35396c1c761661b69f2b` |
| writing_progress | 6 | `4870aab15ac31ccf935eefe3befd42a0` |
| auth.users (ids) | 6 | `4b1823431e8eb82aaf5a8db038f5a3c0` |
| auth.identities (ids) | 7 | `0e3d0d6774092926cc1a274d624725b2` |
| políticas `public` | 51 | `df73139552ac6741562bfe65819949a3` |
| funciones `public` | 10 | `aa6fabb69c082f3d41cce1038c6fc871` |

> **Advertencia importante:** estas huellas son válidas **mientras nadie cambie datos** en producción. Si la app recibe cambios entre hoy y el respaldo (una nueva historia, un cambio de progreso de lectura…), las huellas de esas tablas cambiarán legítimamente. Por eso `backup-kolla.ps1` guarda **su propia** huella de producción tomada en el momento del dump; la restauración debe compararse con **esa**. Las de arriba sirven como referencia del estado a esta fecha.

### 5.2 Criterios de aceptación de K0-08
- [ ] Existe `kolla_full_<fecha>.dump` fuera del repo, con SHA-256 registrado y, de preferencia, copia en un segundo medio.
- [ ] `pg_restore --list` muestra tablas de `public` y de `auth`.
- [ ] La restauración en local termina sin errores que impidan crear/cargar `public` y `auth`.
- [ ] **Conteos y md5 de las 14 tablas `public`, `auth.users`, `auth.identities`, políticas y funciones coinciden** con la huella de producción del momento del respaldo.
- [ ] La base de prueba local se elimina (o se documenta que se conserva) y el `.dump` queda protegido.
- [ ] Resultado registrado en el Plan Maestro (§17) con las huellas.

### 5.3 Qué demuestra y qué no
Demuestra que el dump **contiene y puede reconstruir** datos, usuarios y reglas. **No** demuestra que Supabase (Auth, API) funcione con esa restauración en un proyecto nuevo (para eso haría falta restaurar en un proyecto Supabase real y reconfigurar claves/proveedores); ese es un ensayo de *recuperación ante desastre* que queda fuera de K0-08.

## 6. Plan alternativo si no puedes instalar PostgreSQL

Menos fiable; solo como mínimo viable:
1. Conservar el JSON ya verificado (contenido).
2. Anotar en el Dashboard: **Authentication → Users** (los 6 usuarios y sus IDs) y proveedor Google.
3. Ante una pérdida total, las cuentas podrían recrearse con la API de administración conservando los **mismos UUID**, pero **se perderían las contraseñas** (los usuarios de email deberían restablecerlas). *(HIPÓTESIS: la API admin acepta fijar el `id`; no se ha probado.)*
Esto **no** cumple los criterios de §5.2.

## 7. Riesgos que este documento deja registrados
- **Plan Free:** sin copias diarias ni PITR (a confirmar en el Dashboard). Este dump sería la **única** copia completa; conviene repetirlo antes de cada migración (M1…M9) y periódicamente.
- **Pausa por inactividad:** el proyecto estuvo pausado y los proyectos Free se pausan tras un periodo sin actividad; un proyecto pausado durante demasiado tiempo puede no ser restaurable según la política de Supabase vigente (verificar). Mantener actividad o programar el respaldo.
- **Datos sensibles en el dump** (hashes, correos): tratarlo como secreto.
- **Alcance:** el dump no incluye configuración de Auth, secretos ni Edge Functions (K0-07).

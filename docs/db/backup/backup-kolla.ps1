<#
  K0-08 — Respaldo COMPLETO de Kolla (Supabase). Ejecutar en PowerShell por la persona propietaria.
  - pg_dump es SOLO LECTURA: no modifica la base de producción.
  - No guarda contraseñas en disco, en variables persistentes ni en el historial; se piden de forma oculta
    y la variable PGPASSWORD solo existe en este proceso mientras corre cada comando.
  - El resultado contiene HASHES DE CONTRASEÑA y correos de usuarios reales: guárdalo FUERA del
    repositorio, idealmente cifrado, y nunca lo subas a git ni lo compartas.

  Uso:
    # 1) Solo comprobar conexión y permisos (NO crea ningún respaldo):
    .\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly
    # 2) Respaldo real:
    .\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin"
  -PgBin  Carpeta con pg_dump/psql/pg_restore (p. ej. el zip oficial descomprimido). Solo afecta a este
          proceso; NO modifica el PATH del sistema. Si ya están en el PATH, puede omitirse.
#>
param(
  [string]$PgBin,
  [switch]$ConnectOnly
)
$ErrorActionPreference = 'Stop'

if ($PgBin) {
  if (-not (Test-Path (Join-Path $PgBin 'pg_dump.exe'))) { throw "No encuentro pg_dump.exe en '$PgBin'." }
  $env:PATH = "$PgBin;$env:PATH"   # solo para este proceso
}
foreach ($tool in 'pg_dump','psql','pg_restore') {
  if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "Falta '$tool'. Indica -PgBin con la carpeta bin del cliente PostgreSQL 17." }
}
$ver = (& pg_dump --version)
Write-Host "Usando: $ver  ($((Get-Command pg_dump).Source))"
if ($ver -notmatch ' 17\.') { Write-Warning 'pg_dump NO es versión 17; el servidor es PostgreSQL 17.6. Un cliente más antiguo se negará a volcar.' }
$sig = Get-AuthenticodeSignature (Get-Command pg_dump).Source
Write-Host "Firma digital de pg_dump.exe: $($sig.Status) — $($sig.SignerCertificate.Subject)"

$dbHost = Read-Host 'Host del Session pooler (Dashboard > Connect; p. ej. aws-0-us-east-1.pooler.supabase.com o aws-1-...)'
if ($dbHost -like 'db.*.supabase.co') { throw 'Ese es el host de conexión DIRECTA (solo IPv6). Este equipo no tiene IPv6: usa el Session pooler.' }
$dbUser = Read-Host 'Usuario (formato postgres.<ref-del-proyecto>)'
$sec    = Read-Host 'Contraseña de la base de datos (no se guarda)' -AsSecureString
$bstr   = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
$stamp  = Get-Date -Format 'yyyyMMdd-HHmmss'
$conn   = @('--host', $dbHost, '--port', '5432', '--username', $dbUser, '--dbname', 'postgres')

try {
  $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)

  # 0) Comprobación de conexión y permisos (solo lectura)
  Write-Host "`n== Comprobación de conexión y permisos (solo lectura) =="
  $probe = @'
SELECT current_user AS usuario, current_setting('server_version') AS version,
       (SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user) AS bypass_rls,
       has_table_privilege('auth.users','SELECT') AS puede_leer_auth_users,
       (SELECT count(*) FROM auth.users) AS auth_users,
       (SELECT count(*) FROM public.stories) AS stories,
       (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
         WHERE n.nspname IN ('public','auth','storage') AND c.relkind IN ('r','p','v','m','f')
           AND NOT has_table_privilege(c.oid,'SELECT')) AS relaciones_sin_select;
'@
  & psql @conn -X -v ON_ERROR_STOP=1 -c $probe
  if ($LASTEXITCODE -ne 0) { throw 'No se pudo conectar o consultar. Revisa host/usuario/contraseña (no los compartas conmigo; solo el mensaje de error).' }
  Write-Host 'Esperado (verificado el 2026-11-18 con la base real): usuario postgres.<ref> -> bypass_rls=t, puede_leer_auth_users=t, auth_users=6, stories=11, relaciones_sin_select=0'

  if ($ConnectOnly) { Write-Host "`nModo -ConnectOnly: no se creó ningún archivo. Fin."; return }

  $outDir = Read-Host 'Carpeta de salida FUERA del repo (ej. D:\VEXORA\FOREGE\backups\kolla-full-2026-11-18)'
  if ($outDir -match 'ComunidadLectoraKolla') { throw 'La carpeta de salida no puede estar dentro del repositorio.' }
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null

  # 1) Respaldo completo restaurable (formato custom): public + auth + storage
  & pg_dump @conn --format=custom --no-owner --schema=public --schema=auth --schema=storage `
      --file "$outDir\kolla_full_$stamp.dump"
  if ($LASTEXITCODE -ne 0) { throw 'pg_dump (completo) falló. Copia el mensaje de error y compártelo (sin la contraseña).' }

  # 2) DDL legible de public (tablas, políticas RLS, funciones, triggers, GRANT)
  & pg_dump @conn --format=plain --schema-only --no-owner --schema=public `
      --file "$outDir\schema_public_$stamp.sql"
  if ($LASTEXITCODE -ne 0) { throw 'pg_dump (esquema) falló.' }

  # 3) Extensiones instaladas y huella de producción (solo lectura)
  & psql @conn -X -c '\dx' *> "$outDir\extensions_$stamp.txt"
  & psql @conn -X -f "$PSScriptRoot\fingerprint.sql" *> "$outDir\fingerprint_produccion_$stamp.txt"
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

# 4) Inventario y sumas de verificación
& pg_restore --list "$outDir\kolla_full_$stamp.dump" > "$outDir\kolla_full_$stamp.toc.txt"
Get-ChildItem $outDir -File | Get-FileHash -Algorithm SHA256 |
  ForEach-Object { "$($_.Hash)  $(Split-Path $_.Path -Leaf)" } | Set-Content "$outDir\SHA256SUMS.txt"

Write-Host "`nListo. Archivos en: $outDir"
Get-ChildItem $outDir -File | Select-Object Name, Length | Format-Table -AutoSize
Write-Host 'Siguiente paso: ejecutar verify-restore.ps1 (restauración AISLADA en tu PC) y compartir solo el resumen, nunca el .dump.'

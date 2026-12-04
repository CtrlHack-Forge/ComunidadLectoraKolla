<#
  K0-08 — Respaldo COMPLETO de Kolla (Supabase). Ejecutar en PowerShell por la persona propietaria.
  - pg_dump es SOLO LECTURA: no modifica la base de producción.
  - La contraseña NUNCA se pasa como argumento ni se guarda: se pide de forma oculta y solo vive en la
    variable de entorno PGPASSWORD de ESTE proceso, que se elimina al terminar (bloque finally).
  - El resultado contiene HASHES DE CONTRASEÑA y correos de usuarios reales: guárdalo FUERA del
    repositorio, idealmente cifrado, y nunca lo subas a git ni lo compartas.

  Ejecútalo en una ventana de PowerShell NORMAL (interactiva), no desde un comando que no deje escribir.

  Uso:
    # 1) Solo comprobar conexión y permisos (NO crea ningún archivo):
    .\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -ConnectOnly
    # 2) Respaldo real:
    .\backup-kolla.ps1 -PgBin "D:\tools\postgresql-17.12\bin"
  Opcional (datos NO secretos; evitan que te los pregunte):
    -DbHost aws-0-us-east-1.pooler.supabase.com  -DbUser postgres.<ref-del-proyecto>
  -PgBin  Carpeta con pg_dump/psql/pg_restore. Solo afecta a este proceso; NO modifica el PATH del sistema.
#>
param(
  [string]$PgBin,
  [switch]$ConnectOnly,
  [string]$DbHost,
  [string]$DbUser
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'kolla-pg-helpers.ps1')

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
Write-Host "Firma digital de pg_dump.exe: $($sig.Status) - $($sig.SignerCertificate.Subject)"

# --- Datos de conexión (no secretos): se validan; nunca pueden quedar vacíos ---
if ($DbHost) { $DbHost = ConvertTo-CleanInput $DbHost } else {
  $DbHost = Read-RequiredText 'Host del Session pooler (Dashboard > Connect; ej. aws-0-us-east-1.pooler.supabase.com o aws-1-...)' `
              { param($v) Test-PgHostName $v } 'Copia el host del Session pooler tal como aparece en Supabase.'
}
if ($DbHost -like 'db.*.supabase.co') { throw 'Ese es el host de conexión DIRECTA (solo IPv6). Este equipo no tiene IPv6: usa el Session pooler.' }
if (-not (Test-PgHostName $DbHost)) { throw "Host no válido: '$DbHost'." }
if ($DbUser) { $DbUser = ConvertTo-CleanInput $DbUser } else {
  $DbUser = Read-RequiredText 'Usuario (formato postgres.<ref-del-proyecto>)' `
              { param($v) Test-PgUserName $v } 'Debe verse como postgres.xxxxxxxxxxxxxxxxxxxx (sin espacios).'
}
if (-not (Test-PgUserName $DbUser)) { throw "Usuario no válido: '$DbUser'." }

if ([Console]::IsInputRedirected) { throw 'Esta ventana no es interactiva: no se puede pedir la contraseña de forma oculta. Usa una ventana de PowerShell normal.' }
$sec = Read-Host 'Contraseña de la base de datos (no se guarda; no se mostrará)' -AsSecureString
if ($sec.Length -eq 0) { throw 'No escribiste la contraseña.' }
$bstr  = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$conn  = New-PgConnArgs -PgHost $DbHost -Port '5432' -User $DbUser -Database 'postgres'

# Resumen NO secreto, para que veas qué se va a usar antes de conectar
Write-Host "`nConexión: host=$DbHost  puerto=5432  usuario=$DbUser  base=postgres  contraseña=(oculta, $($sec.Length) caracteres)"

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
  $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $conn + @('-v','ON_ERROR_STOP=1','-c',$probe))
  if ($r.ExitCode -ne 0) { throw "No se pudo conectar o consultar (código $($r.ExitCode)). Lee el mensaje de psql de arriba; no lo compartas si contiene datos que no quieras publicar (la contraseña nunca aparece)." }
  Write-Host 'Esperado (verificado el 2026-11-18 con la base real): usuario postgres.<ref> -> bypass_rls=t, puede_leer_auth_users=t, auth_users=6, stories=11, relaciones_sin_select=0'

  if ($ConnectOnly) { Write-Host "`nModo -ConnectOnly: no se creó ningún archivo. Fin."; return }

  $outDir = ConvertTo-CleanInput (Read-Host 'Carpeta de salida FUERA del repo (ej. D:\VEXORA\FOREGE\backups\kolla-full-2026-11-18)')
  if ([string]::IsNullOrWhiteSpace($outDir)) { throw 'No indicaste carpeta de salida.' }
  if ($outDir -match 'ComunidadLectoraKolla') { throw 'La carpeta de salida no puede estar dentro del repositorio.' }
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null

  # 1) Respaldo completo restaurable (formato custom): public + auth + storage
  $r = Invoke-Pg -Exe 'pg_dump' -ArgList ($conn + @('--format=custom','--no-owner','--schema=public','--schema=auth','--schema=storage',"--file=$outDir\kolla_full_$stamp.dump"))
  if ($r.ExitCode -ne 0) { throw 'pg_dump (completo) falló. Copia el mensaje de error y compártelo (sin datos sensibles).' }

  # 2) DDL legible de public (tablas, políticas RLS, funciones, triggers, GRANT)
  $r = Invoke-Pg -Exe 'pg_dump' -ArgList ($conn + @('--format=plain','--schema-only','--no-owner','--schema=public',"--file=$outDir\schema_public_$stamp.sql"))
  if ($r.ExitCode -ne 0) { throw 'pg_dump (esquema) falló.' }

  # 3) Extensiones y huella de producción (solo lectura). Se usa -o para que psql escriba el archivo (UTF-8).
  $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $conn + @('-c','\dx','-o',"$outDir\extensions_$stamp.txt"))
  if ($r.ExitCode -ne 0) { throw 'No se pudo guardar la lista de extensiones.' }
  $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $conn + @('-f',"$PSScriptRoot\fingerprint.sql",'-o',"$outDir\fingerprint_produccion_$stamp.txt"))
  if ($r.ExitCode -ne 0) { throw 'No se pudo calcular la huella de producción.' }

  # 4) Inventario del dump (sin conexión a la base) y sumas de verificación
  $r = Invoke-Pg -Exe 'pg_restore' -ArgList @('--list',"--file=$outDir\kolla_full_$stamp.toc.txt","$outDir\kolla_full_$stamp.dump")
  if ($r.ExitCode -ne 0) { throw 'pg_restore --list falló: el dump puede estar incompleto.' }
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

Get-ChildItem $outDir -File | Get-FileHash -Algorithm SHA256 |
  ForEach-Object { "$($_.Hash)  $(Split-Path $_.Path -Leaf)" } | Out-File -FilePath "$outDir\SHA256SUMS.txt" -Encoding utf8

Write-Host "`nListo. Archivos en: $outDir"
Get-ChildItem $outDir -File | Select-Object Name, Length | Format-Table -AutoSize
Write-Host 'Siguiente paso: ejecutar verify-restore.ps1 (restauración AISLADA en tu PC) y compartir solo el resumen, nunca el .dump.'

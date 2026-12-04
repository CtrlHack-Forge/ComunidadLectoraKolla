<#
  K0-08 — Verificación de restauración en un PostgreSQL LOCAL y AISLADO.
  Seguridad:
   - Solo se conecta a localhost. Rechaza cualquier otro host (nunca toca producción).
   - Modo -TempServer: levanta un servidor PORTÁTIL y TEMPORAL (sin instalar nada, sin servicio de Windows,
     sin tocar el registro) a partir del zip oficial; escucha solo en 127.0.0.1, con contraseña aleatoria que
     vive solo en memoria; al terminar lo detiene y borra su carpeta de datos.
   - Sin -TempServer: usa un PostgreSQL local que ya tengas (se te pide su contraseña de forma oculta).
   - Ninguna contraseña se pasa como argumento: solo PGPASSWORD del proceso, que se elimina al terminar.
  Ejecútalo en una ventana de PowerShell NORMAL (interactiva).
  Uso:
    .\verify-restore.ps1 -PgBin "D:\tools\postgresql-17.12\bin" -DumpFile "D:\...\kolla_full_XXXX.dump" -TempServer
#>
param(
  [Parameter(Mandatory)][string]$DumpFile,
  [string]$PgBin,
  [switch]$TempServer,
  [string]$DbHost = '127.0.0.1',
  [int]$Port = 55433,
  [string]$LocalUser = 'postgres',
  [string]$TestDb = 'kolla_restore_test'
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'kolla-pg-helpers.ps1')

if ($DbHost -notin @('localhost','127.0.0.1','::1')) { throw "Por seguridad solo se admite localhost. Recibido: $DbHost" }
if (-not (Test-Path $DumpFile)) { throw "No existe $DumpFile" }
if ($TestDb -notmatch '^[A-Za-z0-9_]+$') { throw "Nombre de base de prueba no válido: '$TestDb'." }
if ($PgBin) {
  if (-not (Test-Path (Join-Path $PgBin 'pg_restore.exe'))) { throw "No encuentro pg_restore.exe en '$PgBin'." }
  $env:PATH = "$PgBin;$env:PATH"   # solo para este proceso
}
$need = @('psql','pg_restore'); if ($TempServer) { $need += 'initdb','pg_ctl' }
foreach ($tool in $need) { if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) { throw "Falta '$tool'. Usa -PgBin con la carpeta bin del zip oficial (incluye servidor portátil)." } }

$log      = Join-Path (Split-Path $DumpFile) ("restore_log_{0}.txt" -f (Get-Date -Format 'yyyyMMdd-HHmmss'))
$dataDir  = Join-Path $env:TEMP 'kolla_pg_restore_test'
$pwFile   = Join-Path $env:TEMP 'kolla_pg_restore_pw.tmp'
$bstr     = [IntPtr]::Zero
$started  = $false
$c        = New-PgConnArgs -PgHost $DbHost -Port "$Port" -User $LocalUser   # nunca vacío

try {
  if ($TempServer) {
    if (Test-Path $dataDir) { throw "Ya existe $dataDir (resto de una prueba anterior). Revísalo y bórralo tú antes de continuar." }
    # contraseña aleatoria, solo en memoria (el archivo temporal que exige initdb se borra de inmediato)
    $pw = -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
    Set-Content -Path $pwFile -Value $pw -NoNewline -Encoding ascii
    $r = Invoke-Pg -Exe 'initdb' -ArgList @('-D',$dataDir,'-U',$LocalUser,'-A','scram-sha-256',"--pwfile=$pwFile",'-E','UTF8','--no-locale') -Capture
    Remove-Item $pwFile -Force
    if ($r.ExitCode -ne 0) { throw ("initdb falló: " + ($r.Output -join ' | ')) }
    $r = Invoke-Pg -Exe 'pg_ctl' -ArgList @('-D',$dataDir,'-o',"-p $Port -c listen_addresses=127.0.0.1",'-l',(Join-Path $dataDir 'server.log'),'-w','start') -Capture
    if ($r.ExitCode -ne 0) { throw 'No arrancó el servidor temporal (mira server.log en la carpeta de datos).' }
    $started = $true
    $env:PGPASSWORD = $pw
    Write-Host "Servidor temporal en 127.0.0.1:$Port (se borrará al terminar)."
  } else {
    if ([Console]::IsInputRedirected) { throw 'Esta ventana no es interactiva: no se puede pedir la contraseña de forma oculta.' }
    $sec  = Read-Host "Contraseña del usuario '$LocalUser' de TU PostgreSQL local" -AsSecureString
    if ($sec.Length -eq 0) { throw 'No escribiste la contraseña.' }
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  }

  $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $c + @('-d','postgres','-tAc',"SELECT 1 FROM pg_database WHERE datname='$TestDb'")) -Capture
  if ($r.ExitCode -ne 0) { throw ("No se pudo consultar el servidor local: " + ($r.Output -join ' | ')) }
  if ((($r.Output -join '').Trim()) -eq '1') {
    $ans = Read-Host "La base local '$TestDb' ya existe. ¿Borrarla y recrearla? (escribe SI)"
    if ($ans -ne 'SI') { throw 'Cancelado.' }
    $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $c + @('-d','postgres','-c',"DROP DATABASE $TestDb")) -Capture
    if ($r.ExitCode -ne 0) { throw ("No se pudo borrar la base de prueba: " + ($r.Output -join ' | ')) }
  }
  $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $c + @('-d','postgres','-c',"CREATE DATABASE $TestDb")) -Capture
  if ($r.ExitCode -ne 0) { throw ("No se pudo crear la base de prueba: " + ($r.Output -join ' | ')) }

  # Roles estándar de Supabase (vacíos, sin login) para que GRANT/OWNER del dump no fallen
  $roles = @'
DO $$ DECLARE r text; BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role','authenticator','supabase_auth_admin','supabase_admin','dashboard_user','supabase_storage_admin','pgbouncer']
  LOOP IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname=r) THEN EXECUTE format('CREATE ROLE %I NOLOGIN', r); END IF; END LOOP;
END $$;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
'@
  $r = Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $c + @('-d',$TestDb,'-v','ON_ERROR_STOP=1','-c',$roles)) -Capture
  if ($r.ExitCode -ne 0) { throw ("No se pudieron crear los roles/extensiones de prueba: " + ($r.Output -join ' | ')) }

  # Restauración (solo en el servidor LOCAL). Se registran errores; algunos son esperables (roles/extensiones propios de Supabase).
  $r = Invoke-Pg -Exe 'pg_restore' -ArgList ($c + @("--dbname=$TestDb",'--no-owner','--verbose',$DumpFile)) -LogFile $log
  Write-Host "Restauración terminada (código $($r.ExitCode)). Log: $log"
  Write-Host 'Errores encontrados en el log (revísalos; los de extensiones/roles de Supabase son esperables):'
  Select-String -Path $log -Pattern 'error' | Select-Object -First 40 | ForEach-Object { $_.Line }

  Write-Host "`n=== HUELLA DE LA RESTAURACIÓN ==="
  [void](Invoke-Pg -Exe 'psql' -ArgList (@('-X') + $c + @('-d',$TestDb,'-f',"$PSScriptRoot\fingerprint.sql")))
  Write-Host "`nCompárala con la huella de producción tomada al respaldar (fingerprint_produccion_*.txt) y con docs/db/backup/K0-08_RESPALDO_COMPLETO.md §5.1."
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  if (Test-Path $pwFile) { Remove-Item $pwFile -Force }
  if ($started) {
    [void](Invoke-Pg -Exe 'pg_ctl' -ArgList @('-D',$dataDir,'-m','fast','-w','stop') -Capture)
    $del = Read-Host "Servidor temporal detenido. ¿Borrar su carpeta de datos '$dataDir' (contiene la copia restaurada)? (escribe SI)"
    if ($del -eq 'SI') { Remove-Item $dataDir -Recurse -Force; Write-Host 'Carpeta de datos temporal borrada.' }
    else { Write-Host "Se conserva $dataDir. Bórrala cuando termines (contiene datos reales)." }
  } elseif (-not $TempServer) {
    Write-Host "`nCuando termines: DROP DATABASE $TestDb;  en tu PostgreSQL local."
  }
}

<#
  Funciones compartidas por backup-kolla.ps1 y verify-restore.ps1 (K0-08). No hace nada por sí solo.

  Por qué existe (error real encontrado el 2026-11-18):
  - PowerShell 5.1 ELIMINA los argumentos vacíos al llamar a un .exe. Con host y usuario vacíos,
    "--host '' --port 5432 --username '' --dbname postgres" llegaba a psql como
    "--host --port 5432 --username --dbname postgres" y todo se desplazaba una posición
    ("no se pudo traducir el nombre «--port»", "se ignoró argumento extra «postgres»").
    Solución: (1) validar que ningún valor esté vacío y (2) usar SIEMPRE la forma --opcion=valor.
  - Con $ErrorActionPreference='Stop', lo que un .exe escribe por stderr y se redirige (*>) lanza una
    excepción terminante. Solución: Invoke-Pg trabaja con 'Continue' y comprueba el código de salida.
  - El operador > de PowerShell 5.1 escribe UTF-16. Solución: archivos de texto con Out-File -Encoding utf8
    o con la opción -o/-f del propio programa.
  - Las contraseñas NUNCA se pasan como argumento; solo por la variable de entorno PGPASSWORD del proceso.
#>

function Test-PgHostName { param([string]$Value)
  return ($Value -match '^[A-Za-z0-9]([A-Za-z0-9.\-]*[A-Za-z0-9])?$')
}
function Test-PgUserName { param([string]$Value)
  return ($Value -match '^[A-Za-z0-9._\-]+$')
}

# Limpia lo que suele pegarse por error: espacios, saltos de línea y comillas envolventes.
function ConvertTo-CleanInput { param([string]$Value)
  if ($null -eq $Value) { return '' }
  return $Value.Trim().Trim('"').Trim("'").Trim()
}

# Pide un dato NO secreto. Falla con un mensaje claro si queda vacío o tiene formato inválido.
function Read-RequiredText {
  param([Parameter(Mandatory)][string]$Prompt, [Parameter(Mandatory)][scriptblock]$Validator, [Parameter(Mandatory)][string]$Hint)
  if ([Console]::IsInputRedirected) {
    throw 'Esta ventana no es interactiva (la entrada está redirigida). Abre una ventana de PowerShell normal y ejecuta el script ahí; no lo lances desde un comando que no permita escribir.'
  }
  $v = ConvertTo-CleanInput (Read-Host $Prompt)
  if ([string]::IsNullOrWhiteSpace($v)) { throw "No escribiste nada. $Hint" }
  if (-not (& $Validator $v)) { throw "Formato no válido: '$v'. $Hint" }
  return $v
}

# Construye los argumentos de conexión SIEMPRE en forma --opcion=valor y nunca con valores vacíos.
function New-PgConnArgs {
  param([Parameter(Mandatory)][string]$PgHost, [Parameter(Mandatory)][string]$Port,
        [Parameter(Mandatory)][string]$User, [string]$Database)
  foreach ($pair in @(@('host',$PgHost), @('puerto',$Port), @('usuario',$User))) {
    if ([string]::IsNullOrWhiteSpace($pair[1])) { throw "El valor de '$($pair[0])' está vacío; no se construye la conexión." }
  }
  $a = @("--host=$PgHost", "--port=$Port", "--username=$User")
  if ($Database) { $a += "--dbname=$Database" }
  return $a
}

# Ejecuta un programa de PostgreSQL de forma segura en PowerShell 5.1.
#   (sin -LogFile ni -Capture) salida directa a la consola
#   -LogFile  : stdout+stderr combinados a un archivo UTF-8
#   -Capture  : devuelve la salida combinada en .Output
# Devuelve un objeto con ExitCode y Output. Nunca lanza excepción por escribir en stderr.
function Invoke-Pg {
  param([Parameter(Mandatory)][string]$Exe, [Parameter(Mandatory)][string[]]$ArgList,
        [string]$LogFile, [switch]$Capture)
  foreach ($a in $ArgList) {
    if ([string]::IsNullOrEmpty($a)) { throw "Argumento vacío detectado al llamar a '$Exe': PowerShell 5.1 lo eliminaría y desplazaría el resto." }
  }
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  $out = $null
  try {
    if ($LogFile -or $Capture) {
      $out = & $Exe @ArgList 2>&1 | ForEach-Object { "$_" }
      $code = $LASTEXITCODE
      if ($LogFile) { $out | Out-File -FilePath $LogFile -Encoding utf8 }
    } else {
      & $Exe @ArgList | Out-Host
      $code = $LASTEXITCODE
    }
  } finally { $ErrorActionPreference = $prev }
  return [pscustomobject]@{ ExitCode = $code; Output = $out }
}

<#
    JKN Aromas - Publicar en GitHub Pages
    --------------------------------------
    Uso:  clic derecho sobre este archivo -> "Ejecutar con PowerShell"
          (o en PowerShell:  .\publicar.ps1 )

    Qué hace:
      1. Crea el repositorio en tu cuenta de GitHub (si no existe).
      2. Sube la web.
      3. Activa GitHub Pages.
      4. Corrige las URLs (canonical, sitemap, robots) con la dirección final.

    Usa la credencial de GitHub que ya tienes guardada en Windows.
    Si no la encuentra, te pedirá un token (github.com/settings/tokens con permiso "repo").
#>

param(
    [string]$Usuario = "MarlonRD",
    [string]$Repositorio = "jkn-aromas"
)

$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $raiz
$api = "https://api.github.com"

function Fallo($mensaje) {
    Write-Host ""
    Write-Host "  X  $mensaje" -ForegroundColor Red
    Read-Host "`nPresiona Enter para salir"
    exit 1
}

Write-Host ""
Write-Host "  JKN AROMAS - publicar en GitHub Pages" -ForegroundColor Yellow
Write-Host "  ====================================" -ForegroundColor Yellow
Write-Host ""

if (-not (Test-Path (Join-Path $raiz ".git"))) {
    Fallo "No encuentro el repositorio git en esta carpeta."
}

# ---------- 1. credencial ----------
$token = $null
try {
    $ayudante = & git --exec-path
    $wincred = Join-Path $ayudante "git-credential-wincred.exe"
    if (Test-Path $wincred) {
        $salida = "protocol=https`nhost=github.com`n`n" | & $wincred get 2>$null
        $linea = $salida -split "`n" | Where-Object { $_ -like "password=*" }
        if ($linea) { $token = ($linea -replace "password=", "").Trim() }
    }
} catch { }

if (-not $token) {
    Write-Host "  Necesito un token de GitHub." -ForegroundColor Cyan
    Write-Host "  Crearlo aqui: https://github.com/settings/tokens/new?scopes=repo&description=JKN%20Aromas" -ForegroundColor Gray
    $token = Read-Host "  Pega el token"
    if (-not $token) { Fallo "Sin token no puedo continuar." }
}
$token = $token.Trim()

$cabeceras = @{
    Authorization          = "token $token"
    Accept                 = "application/vnd.github+json"
    "User-Agent"           = "jkn-aromas-web"
}

# ---------- 2. comprobar token ----------
try {
    $yo = Invoke-RestMethod "$api/user" -Headers $cabeceras -TimeoutSec 30
} catch {
    Fallo "El token no es valido o no tiene permisos. Detalle: $($_.Exception.Message)"
}
$Usuario = $yo.login
Write-Host "  Conectado como: $Usuario" -ForegroundColor Green

# ---------- 3. crear repositorio ----------
$repoApi = "$api/repos/$Usuario/$Repositorio"
$existe = $false
try {
    Invoke-RestMethod $repoApi -Headers $cabeceras -TimeoutSec 30 | Out-Null
    $existe = $true
    Write-Host "  El repositorio $Repositorio ya existe." -ForegroundColor Gray
} catch { }

if (-not $existe) {
    $cuerpo = @{
        name        = $Repositorio
        description = "Catalogo web JKN Aromas - perfumes con precios"
        private     = $false
        has_issues  = $false
        has_wiki    = $false
    } | ConvertTo-Json
    try {
        Invoke-RestMethod "$api/user/repos" -Method Post -Headers $cabeceras -Body $cuerpo -ContentType "application/json" -TimeoutSec 30 | Out-Null
        Write-Host "  Repositorio $Repositorio creado." -ForegroundColor Green
    } catch {
        Fallo "No pude crear el repositorio. Crealo a mano en https://github.com/new (nombre: $Repositorio, publico) y vuelve a ejecutar. Detalle: $($_.Exception.Message)"
    }
}

# ---------- 4. subir la web ----------
$remotoLimpio = "https://github.com/$Usuario/$Repositorio.git"
$remotoConToken = "https://x-access-token:$token@github.com/$Usuario/$Repositorio.git"

git remote remove origin 2>$null | Out-Null
git remote add origin $remotoLimpio

Write-Host "  Subiendo archivos (707 archivos, ~12 MB)..." -ForegroundColor Cyan
git push --quiet $remotoConToken "main:main" 2>&1 | Where-Object { $_ -notmatch "warning:" } | ForEach-Object { "    $_" }
if ($LASTEXITCODE -ne 0) {
    Fallo "Fallo el envio. Verifica que el token tenga permiso 'repo'."
}
Write-Host "  Archivos publicados." -ForegroundColor Green

# ---------- 5. activar Pages ----------
$paginas = @{ source = @{ branch = "main"; path = "/" } } | ConvertTo-Json -Depth 4
try {
    Invoke-RestMethod "$repoApi/pages" -Method Post -Headers $cabeceras -Body $paginas -ContentType "application/json" -TimeoutSec 40 | Out-Null
    Write-Host "  GitHub Pages activado." -ForegroundColor Green
} catch {
    try {
        Invoke-RestMethod "$repoApi/pages" -Method Put -Headers $cabeceras -Body $paginas -ContentType "application/json" -TimeoutSec 40 | Out-Null
        Write-Host "  GitHub Pages actualizado." -ForegroundColor Green
    } catch {
        Write-Host "  No pude activar Pages desde aqui." -ForegroundColor Yellow
        Write-Host "  Actívalo en: https://github.com/$Usuario/$Repositorio/settings/pages" -ForegroundColor Yellow
        Write-Host "  (Source: Deploy from a branch -> main -> /root -> Save)" -ForegroundColor Gray
    }
}

# ---------- 6. dirección final ----------
$urlSitio = "https://$Usuario.github.io/$Repositorio/"
Write-Host ""
Write-Host "  Tu web quedara en: $urlSitio" -ForegroundColor Yellow

# ---------- 7. actualizar las URLs del proyecto ----------
$viejo = "https://jknaromas.pages.dev"
$cambiado = $false
foreach ($archivo in @("index.html", "robots.txt", "sitemap.xml")) {
    $ruta = Join-Path $raiz $archivo
    if (Test-Path $ruta) {
        $texto = Get-Content $ruta -Raw -Encoding UTF8
        if ($texto -match [regex]::Escape($viejo)) {
            $texto = $texto -replace [regex]::Escape($viejo), $urlSitio.TrimEnd("/")
            [System.IO.File]::WriteAllText($ruta, $texto, (New-Object System.Text.UTF8Encoding($false)))
            $cambiado = $true
        }
    }
}

if ($cambiado) {
    git add index.html robots.txt sitemap.xml
    git commit --quiet -m "Ajustar URLs al dominio de GitHub Pages"
    git push --quiet $remotoConToken "main:main" 2>&1 | Where-Object { $_ -notmatch "warning:" } | Out-Null
    Write-Host "  Enlaces del sitio actualizados." -ForegroundColor Green
}

Write-Host ""
Write-Host "  Listo. GitHub tarda 1-2 minutos en publicar la primera vez." -ForegroundColor Green
Write-Host "  Abre: $urlSitio" -ForegroundColor Cyan
Write-Host ""
Read-Host "Presiona Enter para cerrar"

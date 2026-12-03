<#
    JKN Aromas - Publicar en Cloudflare Pages sin compartir datos
    ------------------------------------------------------------
    Uso: clic derecho sobre este archivo -> "Ejecutar con PowerShell"

    Qué hace:
      1. Abre tu navegador para que inicies sesion en Cloudflare (tu decides).
      2. Crea el proyecto "jknaromas".
      3. Sube la web.
      4. Te da la direccion final: https://jknaromas.pages.dev

    No guarda contrasenas ni envia nada a nadie: usa el inicio de sesion
    oficial (OAuth) de Cloudflare en tu propio navegador.
#>

$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $raiz

function Fallo($mensaje) {
    Write-Host ""
    Write-Host "  X  $mensaje" -ForegroundColor Red
    Read-Host "`nPresiona Enter para salir"
    exit 1
}

Write-Host ""
Write-Host "  JKN AROMAS - publicar en Cloudflare Pages" -ForegroundColor Yellow
Write-Host "  =========================================" -ForegroundColor Yellow
Write-Host ""

# --- buscar node ---
$nodeCandidatos = @(
    "C:\Users\Marlon\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe",
    (Get-Command node -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source)
) | Where-Object { $_ -and (Test-Path $_) }

if (-not $nodeCandidatos) {
    Fallo "No encuentro Node.js. Instalalo desde https://nodejs.org (version LTS) y vuelve a ejecutar."
}
$node = $nodeCandidatos[0]

# --- buscar wrangler ---
$wrangler = Join-Path $raiz "_deploy\node_modules\wrangler\bin\wrangler.js"
if (-not (Test-Path $wrangler)) {
    Write-Host "  Preparando herramientas (solo la primera vez)..." -ForegroundColor Cyan
    $pnpm = "C:\Users\Marlon\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\pnpm\bin\pnpm.mjs"
    if (-not (Test-Path $pnpm)) { Fallo "Falta la herramienta pnpm y no puedo instalarla sola." }
    New-Item -ItemType Directory -Force "_deploy" | Out-Null
    if (-not (Test-Path "_deploy\package.json")) {
        '{"name":"jkn-deploy","private":true}' | Set-Content "_deploy\package.json" -Encoding utf8
    }
    Push-Location "_deploy"
    & $node $pnpm add wrangler --node-linker=hoisted | Out-Null
    Pop-Location
    if (-not (Test-Path $wrangler)) { Fallo "No pude instalar wrangler. Revisa tu conexion a internet." }
}

# --- armar una carpeta limpia solo con la web ---
Write-Host "  Preparando los archivos del sitio..." -ForegroundColor Cyan
$sitio = Join-Path $raiz "_deploy\sitio"
if (Test-Path $sitio) { Remove-Item -Recurse -Force $sitio }
New-Item -ItemType Directory -Force $sitio | Out-Null
foreach ($archivo in @("index.html", "404.html", "robots.txt", "sitemap.xml", ".nojekyll")) {
    $origen = Join-Path $raiz $archivo
    if (Test-Path $origen) { Copy-Item $origen $sitio -Force }
}
Copy-Item (Join-Path $raiz "assets") $sitio -Recurse -Force

$cantidad = (Get-ChildItem $sitio -Recurse -File | Measure-Object).Count
Write-Host "  $cantidad archivos listos." -ForegroundColor Gray

# --- iniciar sesion ---
Write-Host ""
Write-Host "  Se abrira el navegador para entrar a Cloudflare." -ForegroundColor Cyan
Write-Host "  Inicia sesion (o crea la cuenta gratis) y pulsa 'Allow'." -ForegroundColor Gray
Write-Host ""
& $node $wrangler login
if ($LASTEXITCODE -ne 0) {
    Fallo "No se completo el inicio de sesion en Cloudflare."
}

# --- crear proyecto (si existe, se ignora el error) ---
Write-Host "  Creando el proyecto jknaromas..." -ForegroundColor Cyan
& $node $wrangler pages project create jknaromas --production-branch main 2>&1 | Out-Null

# --- subir ---
Write-Host "  Subiendo la web (unos segundos)..." -ForegroundColor Cyan
& $node $wrangler pages deploy $sitio --project-name jknaromas --branch main --force --commit-dirty=true
if ($LASTEXITCODE -ne 0) {
    Fallo "No se pudo publicar. Copia el mensaje de arriba y compartelo."
}

Write-Host ""
Write-Host "  LISTO. Tu web esta en:" -ForegroundColor Green
Write-Host "  https://jknaromas.pages.dev" -ForegroundColor Yellow
Write-Host ""
Write-Host "  La primera vez Cloudflare tarda 1-2 minutos en activar el enlace." -ForegroundColor Gray
Write-Host "  Para actualizar el catalogo, vuelve a ejecutar este archivo." -ForegroundColor Gray
Write-Host ""
Read-Host "Presiona Enter para cerrar"

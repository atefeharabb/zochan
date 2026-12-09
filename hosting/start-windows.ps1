param(
  [string]$SiteUrl = ''
)

# First-run setup on a Windows host (Node 20+).
#
#   powershell -ExecutionPolicy Bypass -File hosting\start-windows.ps1 -SiteUrl https://example.com
#
# Installs dependencies, creates .env, creates the database, seeds it and builds.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

$major = [int](node -p "process.versions.node.split('.')[0]")
if ($major -lt 20) { throw "Node.js 20 or newer is required. Found: $(node -v)" }

Write-Host '== 1/5  environment'
if ($SiteUrl) { node hosting/set-env.mjs "--site-url=$SiteUrl" } else { node hosting/set-env.mjs }

Write-Host '== 2/5  dependencies'
if (Test-Path package-lock.json) { npm ci } else { npm install }
if ($LASTEXITCODE -ne 0) { throw "npm install failed" }

Write-Host '== 3/5  database schema'
npx prisma generate
if ($LASTEXITCODE -ne 0) { throw "prisma generate failed" }
npm run db:push
if ($LASTEXITCODE -ne 0) { throw "db:push failed" }

Write-Host '== 4/5  seed data'
npm run db:seed
if ($LASTEXITCODE -ne 0) { throw "db:seed failed" }

Write-Host '== 5/5  production build'
npm run build
if ($LASTEXITCODE -ne 0) { throw "build failed" }

Write-Host ''
Write-Host 'Build finished. Start the site with: npm start'
Write-Host 'Then open https://<your-domain>/admin/setup to create the first administrator.'

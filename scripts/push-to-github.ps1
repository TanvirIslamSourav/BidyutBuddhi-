# push-to-github.ps1
# Run this in a fresh PowerShell window from the repo root.
# Usage: powershell -ExecutionPolicy Bypass -File scripts\push-to-github.ps1

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)

Write-Host '=== Step 1: Verify git ===' -ForegroundColor Cyan
git --version

Write-Host ''
Write-Host '=== Step 2: Configure git identity (local repo only) ===' -ForegroundColor Cyan
$existingName  = git config user.name
$existingEmail = git config user.email
if (-not $existingName)  { git config user.name  'Tanvir Islam Sourav' }
if (-not $existingEmail) { git config user.email 'tanvir@example.com' }
Write-Host ("user.name  = {0}" -f (git config user.name))
Write-Host ("user.email = {0}" -f (git config user.email))

Write-Host ''
Write-Host '=== Step 3: Initialise repo if needed ===' -ForegroundColor Cyan
if (-not (Test-Path '.git')) {
    git init -b main
} else {
    git rev-parse --is-inside-work-tree
}

Write-Host ''
Write-Host '=== Step 4: Stage all files ===' -ForegroundColor Cyan
git add -A
$stagedCount = (git diff --cached --numeral | Measure-Object).Count
Write-Host ("Staged file count: {0}" -f $stagedCount)

Write-Host ''
Write-Host '=== Step 5: Commit ===' -ForegroundColor Cyan
git commit -m 'Initial commit: BidyutBuddhi (বিদ্যুৎবুদ্ধি) energy intelligence platform

- Next.js 15.5 App Router (TypeScript strict)
- Bilingual UI (en + bn-BD) with Bengali digit shaping
- SQLite via Node 22 node:sqlite (zero native deps)
- Python ML pipeline + rule-based recommendations
- 8 routes (dashboard, consumption, crisis, forecast,
  simulator, recommendations, experiments, settings)
- API: /api/health, /api/metrics (Prometheus), /api/cron/retrain
- Security: CSP + hardening headers via middleware.ts
- Observability: structured JSON logger + Prometheus registry
- Tests: Vitest, 43/43 passing
- Docker + Vercel deploy configs' 2>&1 | Out-String

Write-Host ''
Write-Host '=== Step 6: Configure remote ===' -ForegroundColor Cyan
$remoteUrl = 'https://github.com/TanvirIslamSourav/BidyutBuddhi-.git'
$existing = git remote get-url origin 2>$null
if ($existing -ne $remoteUrl) {
    if ($existing) { git remote remove origin }
    git remote add origin $remoteUrl
}
Write-Host ("origin = {0}" -f (git remote get-url origin))

Write-Host ''
Write-Host '=== Step 7: Push to GitHub ===' -ForegroundColor Cyan
git push -u origin main

Write-Host ''
Write-Host '=== Done ===' -ForegroundColor Green
Write-Host 'If push fails with auth error, you may need to:'
Write-Host '  1. Use GitHub CLI: gh auth login'
Write-Host '  2. Or use a Personal Access Token (PAT) as the password'
Write-Host '  3. Or use SSH: git remote set-url origin git@github.com:TanvirIslamSourav/BidyutBuddhi-.git'
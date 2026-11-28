$ErrorActionPreference = 'Stop'
$collectorRoot = $PSScriptRoot
$repoRoot = Split-Path -Parent $collectorRoot

if (-not (Test-Path -LiteralPath (Join-Path $repoRoot '.git'))) {
  throw "A pasta não parece ser um clone Git: $repoRoot"
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  throw 'Git não está instalado no VPS.'
}

Write-Host 'Atualizando o coletor pelo GitHub...'
& git -C $repoRoot pull --ff-only
if ($LASTEXITCODE -ne 0) { throw 'git pull falhou; confira a conexão/autenticação do repositório.' }

# Encerra somente os processos do coletor desta pasta.
$processes = @(Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" -ErrorAction SilentlyContinue |
  Where-Object {
    $_.CommandLine -and $_.CommandLine.Contains($collectorRoot) -and
    ($_.CommandLine -match 'receiver\.ps1|live-sync\.ps1|sync-live-supabase\.ps1')
  })
foreach ($process in $processes) {
  if ($process.ProcessId -ne $PID) {
    Stop-Process -Id $process.ProcessId -Force -ErrorAction SilentlyContinue
  }
}

Start-Sleep -Seconds 1
Start-Process -FilePath 'powershell.exe' -ArgumentList @(
  '-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',(Join-Path $collectorRoot 'receiver.ps1')
) -WindowStyle Hidden
Start-Process -FilePath 'powershell.exe' -ArgumentList @(
  '-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File',(Join-Path $collectorRoot 'live-sync.ps1')
) -WindowStyle Hidden

$chromePath = Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'
if (Test-Path -LiteralPath $chromePath) {
  Start-Process -FilePath $chromePath -ArgumentList 'chrome://extensions'
}

Write-Host ''
Write-Host 'Coletor local atualizado e reiniciado.'
Write-Host 'No Chrome, clique em Recarregar na extensão Crash History Collector.'
Write-Host 'Depois atualize a aba https://bc.app/game/crash.'

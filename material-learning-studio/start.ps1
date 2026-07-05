$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "First run: creating the Python environment..."
    python -m venv .venv
}

$DepsFingerprint = (Get-FileHash "requirements.txt" -Algorithm SHA256).Hash
$InstalledFingerprint = if (Test-Path ".venv\.deps-ready") {
    (Get-Content ".venv\.deps-ready" -Raw).Trim()
} else {
    ""
}
if ($InstalledFingerprint -ne $DepsFingerprint) {
    Write-Host "Installing backend dependencies..."
    & ".venv\Scripts\python.exe" -m pip install -r requirements.txt
    Set-Content -Path ".venv\.deps-ready" -Value $DepsFingerprint -Encoding ascii
}

if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..."
    Push-Location frontend
    npm install
    Pop-Location
}

$BackendPort = 8765
$FrontendPort = 5173
while (Get-NetTCPConnection -State Listen -LocalPort $FrontendPort -ErrorAction SilentlyContinue) {
    $FrontendPort++
}
if (Get-NetTCPConnection -State Listen -LocalPort $BackendPort -ErrorAction SilentlyContinue) {
    throw "Port $BackendPort is already in use. Stop that process and try again."
}

$BackendArgs = @("-m", "uvicorn", "backend.app:app", "--host", "127.0.0.1", "--port", "$BackendPort")
if (Test-Path ".env") {
    $BackendArgs += @("--env-file", ".env")
}

$Backend = Start-Process `
    -FilePath "$Root\.venv\Scripts\python.exe" `
    -ArgumentList $BackendArgs `
    -WorkingDirectory $Root `
    -WindowStyle Hidden `
    -PassThru

Write-Host ""
Write-Host "Material Learning Studio is running at http://127.0.0.1:$FrontendPort"
Write-Host "Press Ctrl+C to stop."
Write-Host ""

try {
    $env:VITE_API_TARGET = "http://127.0.0.1:$BackendPort"
    Push-Location frontend
    npm run dev -- --host 127.0.0.1 --port $FrontendPort --strictPort
}
finally {
    Pop-Location
    if ($Backend -and -not $Backend.HasExited) {
        Stop-Process -Id $Backend.Id
    }
}

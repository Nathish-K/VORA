# VoiceForAll (VORA) Unified Startup Script
$ErrorActionPreference = "Stop"

$ProjectRoot = $PSScriptRoot
Set-Location -Path $ProjectRoot

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "              VOICE FOR ALL - VORA" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Environment Checks
Write-Host "[OK] Project root: $ProjectRoot" -ForegroundColor Green

# Python Check
$PythonExec = Join-Path $ProjectRoot "venv\Scripts\python.exe"
if (-not (Test-Path $PythonExec)) {
    $PythonExec = "python"
}

if (-not (Get-Command $PythonExec -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Python not found. Please install Python or setup venv." -ForegroundColor Red
    exit 1
}
$pyVersion = & $PythonExec --version 2>&1
Write-Host "[OK] Python detected: $pyVersion" -ForegroundColor Green

# Node.js Check
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] Node.js not found. Please install Node.js." -ForegroundColor Red
    exit 1
}
$nodeVersion = & node -v 2>&1
Write-Host "[OK] Node.js detected: $nodeVersion" -ForegroundColor Green

# npm Check
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "[ERROR] npm not found." -ForegroundColor Red
    exit 1
}
$npmVersion = & npm -v 2>&1
Write-Host "[OK] npm detected: v$npmVersion" -ForegroundColor Green

# 2. Kill any stale processes holding ports 8000 or 5173
Write-Host "Checking for stale processes on ports 8000 / 5173..." -ForegroundColor Gray
$pidsToKill = Get-NetTCPConnection -LocalPort 8000, 5173 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique | Where-Object { $_ -and $_ -gt 4 -and $_ -ne $PID }
if ($pidsToKill) {
    foreach ($p in $pidsToKill) {
        Write-Host "Freeing port process PID $p..." -ForegroundColor Yellow
        try {
            cmd.exe /c "taskkill /F /T /PID $p >nul 2>&1"
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        } catch { }
    }
    Start-Sleep -Seconds 1
}

Write-Host ""
Write-Host "Starting FastAPI backend on http://localhost:8000 ..." -ForegroundColor Yellow
$backendProc = Start-Process -FilePath $PythonExec -ArgumentList "-m uvicorn app.server:app --host 0.0.0.0 --port 8000" -WorkingDirectory $ProjectRoot -PassThru -NoNewWindow

Write-Host "Starting React frontend on http://localhost:5173 ..." -ForegroundColor Yellow
$frontendDir = Join-Path $ProjectRoot "frontend"
$npmExec = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npmExec) { $npmExec = "npm.cmd" }
$frontendProc = Start-Process -FilePath $npmExec -ArgumentList "run dev" -WorkingDirectory $frontendDir -PassThru -NoNewWindow

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "              VORA IS RUNNING" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Backend API:  http://localhost:8000" -ForegroundColor Green
Write-Host "Frontend UI:  http://localhost:5173" -ForegroundColor Green
Write-Host ""
Write-Host "Android device status monitored via http://localhost:8000/api/device/status" -ForegroundColor Gray
Write-Host "Press Ctrl+C to stop all VORA services." -ForegroundColor Yellow
Write-Host ""

# Auto-open browser
try {
    Start-Process "http://localhost:5173"
} catch {
    # Ignore if browser cannot be launched automatically
}

# Monitor processes until interrupted
try {
    while ($true) {
        if ($backendProc.HasExited) {
            Write-Host "[ERROR] FastAPI backend process exited unexpectedly." -ForegroundColor Red
            break
        }
        if ($frontendProc.HasExited) {
            Write-Host "[ERROR] React frontend process exited unexpectedly." -ForegroundColor Red
            break
        }
        Start-Sleep -Seconds 2
    }
} finally {
    Write-Host "`nStopping VORA processes..." -ForegroundColor Yellow
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue
    }
    if ($frontendProc -and -not $frontendProc.HasExited) {
        Stop-Process -Id $frontendProc.Id -Force -ErrorAction SilentlyContinue
    }
    Write-Host "[OK] All VORA processes stopped." -ForegroundColor Green
}

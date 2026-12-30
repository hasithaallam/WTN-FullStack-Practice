# Start all EduPulse backend services in separate minimized windows with 8 GB RAM tuning
param(
    [string]$DbPassword = $env:DB_PASSWORD,
    [string]$KafkaEnabled = "true"
)

if (-not $DbPassword) {
    $sec = Read-Host "Enter local MySQL root password" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    $DbPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

$services = @("auth-service","student-service","faculty-service","course-service","attendance-service","result-service","notification-service","api-gateway")
foreach ($svc in $services) {
    Start-Process powershell -WindowStyle Minimized -ArgumentList "-NoExit", "-File", "$PSScriptRoot\start-service.ps1", "-Service", $svc, "-DbPassword", $DbPassword, "-KafkaEnabled", $KafkaEnabled
    Write-Host "Launched $svc" -ForegroundColor Cyan
    Start-Sleep -Seconds 3
}

Write-Host "All services launched. Gateway: http://localhost:18080" -ForegroundColor Green
Write-Host "Run frontend with: cd frontend && npm run dev" -ForegroundColor Yellow

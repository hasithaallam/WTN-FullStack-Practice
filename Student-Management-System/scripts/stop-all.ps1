# Stop running EduPulse Java microservice processes started from target JARs
Get-CimInstance Win32_Process |
    Where-Object { $_.CommandLine -like "*EduPulse-Student-Management-System*target*1.0.0.jar*" } |
    ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
        Write-Host "Stopped PID $($_.ProcessId)" -ForegroundColor Yellow
    }
Write-Host "Done." -ForegroundColor Green

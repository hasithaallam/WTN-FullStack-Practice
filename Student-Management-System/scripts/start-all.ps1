# Safe sequential launcher for EduPulse microservices (8 GB RAM friendly)
# - NEVER passes the MySQL password on the command line (uses inherited env var only).
# - Clears DB_PASSWORD from parent environment in finally block after launching.
# - Pre-flight checks ports and waits for each service's own /actuator/health UP before starting the next.
# - Preserves external processes on ports 5173, 8080, and 8081 (uses Gateway :18080, Auth :18081, Frontend :5174).
param(
    [string[]]$Services = @(
        "auth-service",
        "student-service",
        "faculty-service",
        "course-service",
        "attendance-service",
        "result-service",
        "notification-service",
        "api-gateway"
    ),
    [ValidateSet("true","false")]
    [string]$KafkaEnabled = "true",
    [int]$HealthTimeoutSec = 55
)

$portMap = @{
    "api-gateway"          = 18080
    "auth-service"         = 18081
    "student-service"      = 8082
    "faculty-service"      = 8083
    "course-service"       = 8084
    "attendance-service"   = 8085
    "result-service"       = 8086
    "notification-service" = 8087
}

$hadExistingDbPw = [bool]$env:DB_PASSWORD
$bstr = [IntPtr]::Zero
$plainPwd = $null

try {
    if (-not $hadExistingDbPw) {
        $sec = Read-Host "Enter local MySQL root password (input hidden)" -AsSecureString
        $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
        $plainPwd = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
        $env:DB_PASSWORD = $plainPwd
    }

    $env:KAFKA_ENABLED = $KafkaEnabled
    $env:GATEWAY_PORT = "18080"
    $env:AUTH_PORT = "18081"
    $env:AUTH_SERVICE_URL = "http://localhost:18081"
    $env:STUDENT_SERVICE_URL = "http://localhost:8082"
    $env:ATTENDANCE_SERVICE_URL = "http://localhost:8085"

    $started = 0
    foreach ($svc in $Services) {
        $port = $portMap[$svc]
        if (-not $port) {
            Write-Host "SKIP unknown service: $svc" -ForegroundColor Yellow
            continue
        }

        $freeMb = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024)
        Write-Host "Pre-flight [$svc] :$port | Free RAM: ${freeMb} MB" -ForegroundColor DarkGray
        if ($freeMb -lt 250) {
            Write-Host "WARN Low free RAM (${freeMb} MB). Close unused apps/tabs if startup slows down." -ForegroundColor Yellow
        }

        $existing = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($existing) {
            Write-Host "SKIP $svc (:$port already listening on PID $($existing.OwningProcess))" -ForegroundColor Yellow
            continue
        }

        $child = Start-Process powershell -WindowStyle Minimized -PassThru `
            -ArgumentList "-NoExit", "-File", "$PSScriptRoot\start-service.ps1", "-Service", $svc
        Write-Host "Launched $svc (shell PID $($child.Id)), waiting for :$port /actuator/health UP..." -ForegroundColor Cyan

        $up = $false
        $sw = [System.Diagnostics.Stopwatch]::StartNew()
        for ($i = 0; $i -lt $HealthTimeoutSec; $i++) {
            Start-Sleep -Seconds 1
            if ($child.HasExited) {
                Write-Host "FAIL $svc => launcher exited early (code $($child.ExitCode))" -ForegroundColor Red
                break
            }
            $listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($listener) {
                try {
                    $h = Invoke-RestMethod -Uri "http://localhost:$port/actuator/health" -TimeoutSec 2
                    if ($h.status -eq "UP") {
                        $up = $true
                        break
                    }
                } catch {}
            }
        }
        $sw.Stop()

        if ($up) {
            Write-Host "PASS $svc (:$port) UP in $($sw.Elapsed.Seconds)s" -ForegroundColor Green
            $started++
        } else {
            Write-Host "FAIL $svc (:$port) did not become healthy within ${HealthTimeoutSec}s" -ForegroundColor Red
        }
    }

    Write-Host ""
    Write-Host "Startup complete ($started launched). API Gateway: http://localhost:18080" -ForegroundColor Green
    Write-Host "EduPulse Frontend (keeps external :5173 untouched): cd frontend; .\node_modules\.bin\vite.cmd --port 5174 --strictPort" -ForegroundColor Yellow
} finally {
    if ($bstr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    $plainPwd = $null
    if (-not $hadExistingDbPw) {
        Remove-Item Env:\DB_PASSWORD -ErrorAction SilentlyContinue
    }
}

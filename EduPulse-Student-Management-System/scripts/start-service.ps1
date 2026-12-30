# Start a single EduPulse microservice with lightweight JVM settings (8 GB RAM friendly)
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("auth-service","student-service","faculty-service","course-service","attendance-service","result-service","notification-service","api-gateway")]
    [string]$Service,
    [string]$DbPassword = $env:DB_PASSWORD,
    [string]$JwtSecret = $env:JWT_SECRET,
    [string]$KafkaEnabled = "true"
)

$root = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $root "backend\$Service\target\$Service-1.0.0.jar"

if (-not (Test-Path $jar)) {
    Write-Error "JAR not found: $jar. Build first with scripts\build-backend.ps1"
    exit 1
}

$env:DB_PASSWORD = $DbPassword
if ($JwtSecret) { $env:JWT_SECRET = $JwtSecret }
$env:KAFKA_ENABLED = $KafkaEnabled

Write-Host "Starting $Service (heap 128m-256m)..." -ForegroundColor Green
& "C:\Program Files\Java\jdk-21\bin\java.exe" -Xms128m -Xmx256m -XX:+UseSerialGC -jar $jar

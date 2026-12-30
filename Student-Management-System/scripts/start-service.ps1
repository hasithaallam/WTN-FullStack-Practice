# Start a single EduPulse microservice with lightweight JVM settings (8 GB RAM friendly)
param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("auth-service","student-service","faculty-service","course-service","attendance-service","result-service","notification-service","api-gateway")]
    [string]$Service,
    [string]$JwtSecret = $env:JWT_SECRET,
    [string]$KafkaEnabled = $(if ($env:KAFKA_ENABLED) { $env:KAFKA_ENABLED } else { "true" })
)

$root = Split-Path -Parent $PSScriptRoot
$jar = Join-Path $root "backend\$Service\target\$Service-1.0.0.jar"

if (-not (Test-Path $jar)) {
    Write-Error "JAR not found: $jar. Build first with: mvn -f backend\pom.xml clean package"
    exit 1
}

if (-not $env:DB_PASSWORD -and $Service -ne "api-gateway") {
    Write-Error "DB_PASSWORD environment variable is not set. Run scripts\start-all.ps1 or set `$env:DB_PASSWORD securely in this terminal."
    exit 1
}

if ($JwtSecret) { $env:JWT_SECRET = $JwtSecret }
$env:KAFKA_ENABLED = $KafkaEnabled

Write-Host "Starting $Service (heap 96m-160m, SerialGC)..." -ForegroundColor Green
& "C:\Program Files\Java\jdk-21\bin\java.exe" -Xms96m -Xmx160m -XX:+UseSerialGC -jar $jar

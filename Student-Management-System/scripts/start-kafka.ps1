# Lightweight script to start local Apache Kafka 4.4.0 in KRaft mode (no ZooKeeper required)
param(
    [string]$KafkaHome = "C:\kafka\kafka_2.13-4.4.0",
    [string]$DataDir = "C:/kafka/kafka_2.13-4.4.0/data/kraft-edupulse"
)

if (-not (Test-Path "$KafkaHome\bin\windows\kafka-server-start.bat")) {
    Write-Error "Kafka not found at $KafkaHome. Pass -KafkaHome '<path>' to specify your installation."
    exit 1
}

$env:KAFKA_HEAP_OPTS = "-Xmx320M -Xms160M"
$localConfig = Join-Path $PSScriptRoot "kafka-edupulse.properties"

if (-not (Test-Path $localConfig)) {
    $src = Get-Content "$KafkaHome\config\server.properties" -Raw
    $updated = $src -replace "log\.dirs=.*", "log.dirs=$DataDir"
    Set-Content -Path $localConfig -Value $updated -Encoding ASCII
}

$metaFile = Join-Path ($DataDir -replace '/', '\') "meta.properties"
if (-not (Test-Path $metaFile)) {
    Write-Host "Formatting Kafka KRaft storage at $DataDir..." -ForegroundColor Cyan
    $clusterId = & "$KafkaHome\bin\windows\kafka-storage.bat" random-uuid
    & "$KafkaHome\bin\windows\kafka-storage.bat" format -t $clusterId -c $localConfig --standalone
}

Write-Host "Starting Apache Kafka (KRaft mode, lightweight 320MB heap)..." -ForegroundColor Green
& "$KafkaHome\bin\windows\kafka-server-start.bat" $localConfig

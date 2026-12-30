# Lightweight script to start local Apache Kafka 4.4.0 in KRaft mode (no ZooKeeper required)
param(
    [string]$KafkaHome = "C:\kafka\kafka_2.13-4.4.0"
)

if (-not (Test-Path "$KafkaHome\bin\windows\kafka-server-start.bat")) {
    Write-Error "Kafka not found at $KafkaHome. Pass -KafkaHome '<path>' to specify your installation."
    exit 1
}

$env:KAFKA_HEAP_OPTS = "-Xmx384M -Xms192M"
$metaDir = "$KafkaHome\data\kraft-edupulse\meta.properties"
if (-not (Test-Path $metaDir)) {
    Write-Host "Formatting Kafka KRaft storage..." -ForegroundColor Cyan
    $clusterId = & "$KafkaHome\bin\windows\kafka-storage.bat" random-uuid
    & "$KafkaHome\bin\windows\kafka-storage.bat" format -t $clusterId -c "$KafkaHome\config\server.properties" --standalone
}

Write-Host "Starting Apache Kafka (KRaft mode, lightweight 384MB heap)..." -ForegroundColor Green
& "$KafkaHome\bin\windows\kafka-server-start.bat" "$KafkaHome\config\server.properties"

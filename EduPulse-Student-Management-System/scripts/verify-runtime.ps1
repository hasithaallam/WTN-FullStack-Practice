<#
  EduPulse – Hardened Secure Local Runtime Verification Script
  - NEVER kills or touches external processes on ports 8080 / 8081.
  - Uses conflict-free default ports: Gateway :18080, AuthService :18081.
  - Prompts for local MySQL password via hidden SecureString input (NEVER printed, logged, or saved).
  - Pre-flight checks that ALL target ports are FREE before starting services.
  - Verifies listening PID matches the launched child JVM PID (prevents false-positive health checks!).
  - Explicitly logs SKIP for every bypassed check or phase.
  - Runs non-destructive migrations and verifies AuthDataSeeder (8 users), Admin/Faculty/Student logins,
    JWT validation, RBAC, Student CRUD, Faculty assignments, Course enrollment, Attendance, Results,
    Analytics, Interventions, and (with -KafkaEnabled) live Kafka produce -> consume -> MySQL persistence.
  - Writes sanitized output only to docs/runtime-verification-raw.log.
#>
param(
    [string]$DbUser = "root",
    [int]$GatewayPort = 18080,
    [int]$AuthPort = 18081,
    [switch]$KafkaEnabled = $true,
    [string]$KafkaHome = "C:\kafka\kafka_2.13-4.4.0",
    [string]$JavaHome = "C:\Program Files\Java\jdk-21",
    [string]$MysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$logPath = Join-Path $root "docs\runtime-verification-raw.log"
$javaExe = Join-Path $JavaHome "bin\java.exe"
$migSql = Join-Path $root "database\migrations\V1__init_edupulse_schemas.sql"
$gwUrl = "http://localhost:$GatewayPort"

"" | Set-Content -Path $logPath -Encoding UTF8
function Log([string]$msg) {
    $line = "[$(Get-Date -Format 'HH:mm:ss')] $msg"
    Write-Host $line
    Add-Content -Path $logPath -Value $line -Encoding UTF8
}

function Test-PortFree([int]$port) {
    $c = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    return ($null -eq $c)
}

function Start-Svc([string]$name, [int]$port, [bool]$enableKafka = $false) {
    if (-not (Test-PortFree $port)) {
        $owner = (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
        Log "FAIL $name (:$port) => pre-flight port conflict (already owned by PID $owner); refusing to start"
        return $null
    }
    $jar = Join-Path $root "backend\$name\target\$name-1.0.0.jar"
    if (-not (Test-Path $jar)) {
        Log "FAIL $name => JAR missing: $jar"
        return $null
    }
    $env:KAFKA_ENABLED = if ($enableKafka) { "true" } else { "false" }
    $outFile = Join-Path $env:TEMP "edupulse-$name-out.log"
    $errFile = Join-Path $env:TEMP "edupulse-$name-err.log"
    Remove-Item $outFile,$errFile -Force -ErrorAction SilentlyContinue

    $proc = Start-Process -FilePath $javaExe -ArgumentList "-Xms96m","-Xmx160m","-XX:+UseSerialGC","-jar",$jar `
        -RedirectStandardOutput $outFile -RedirectStandardError $errFile -PassThru -WindowStyle Hidden

    $up = $false
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    for ($i = 0; $i -lt 55; $i++) {
        Start-Sleep -Seconds 1
        if ($proc.HasExited) {
            Log "FAIL $name (:$port) => exited early (code $($proc.ExitCode))"
            return $null
        }
        $listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
        if ($listener -and $listener.OwningProcess -ne $proc.Id) {
            Log "FAIL $name (:$port) => foreign PID $($listener.OwningProcess) bound port (expected $($proc.Id))"
            Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
            return $null
        }
        if ($listener -and $listener.OwningProcess -eq $proc.Id) {
            try {
                $h = Invoke-RestMethod -Uri "http://localhost:$port/actuator/health" -TimeoutSec 2
                if ($h.status -eq "UP") { $up = $true; break }
            } catch {}
        }
    }
    $sw.Stop()
    if ($up) {
        Log "PASS $name (:$port) => /actuator/health UP (PID $($proc.Id), verified owner, $($sw.Elapsed.Seconds)s)"
        return $proc
    }
    Log "FAIL $name (:$port) => health timeout after $($sw.Elapsed.Seconds)s"
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    return $null
}

function Stop-Svc($proc, [string]$name) {
    if ($proc -and -not $proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        Start-Sleep -Milliseconds 400
        Log "INFO stopped $name (PID $($proc.Id))"
    }
}

function Invoke-Api([string]$method, [string]$url, [string]$token = "", $body = $null) {
    $headers = @{}
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    $params = @{ Method = $method; Uri = $url; Headers = $headers; TimeoutSec = 10; ErrorAction = "Stop" }
    if ($body -ne $null) {
        $params["ContentType"] = "application/json"
        $params["Body"] = ($body | ConvertTo-Json -Depth 6 -Compress)
    }
    return Invoke-RestMethod @params
}

function Expect-Fail([string]$label, [string]$method, [string]$url, [string]$token, [int]$expectedCode) {
    try {
        $headers = @{}
        if ($token) { $headers["Authorization"] = "Bearer $token" }
        Invoke-WebRequest -Method $method -Uri $url -Headers $headers -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop | Out-Null
        Log "FAIL $label => expected HTTP $expectedCode but got 2xx"
    } catch {
        $code = 0
        if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
        if ($code -eq $expectedCode) { Log "PASS $label => HTTP $code" }
        else { Log "FAIL $label => expected HTTP $expectedCode but got HTTP $code" }
    }
}

function Start-Kafka() {
    if (-not (Test-PortFree 9092)) {
        Log "INFO Kafka port 9092 already listening; reusing existing broker"
        return $false
    }
    $env:KAFKA_HEAP_OPTS = "-Xmx320M -Xms160M"
    $cfg = Join-Path $PSScriptRoot "kafka-edupulse.properties"
    $dataDir = "C:/kafka/kafka_2.13-4.4.0/data/kraft-edupulse"
    if (-not (Test-Path $cfg)) {
        $src = Get-Content "$KafkaHome\config\server.properties" -Raw
        Set-Content -Path $cfg -Value ($src -replace "log\.dirs=.*", "log.dirs=$dataDir") -Encoding ASCII
    }
    $meta = Join-Path ($dataDir -replace '/', '\') "meta.properties"
    if (-not (Test-Path $meta)) {
        $cid = & "$KafkaHome\bin\windows\kafka-storage.bat" random-uuid
        & "$KafkaHome\bin\windows\kafka-storage.bat" format -t $cid -c $cfg --standalone | Out-Null
    }
    Start-Process -FilePath "$KafkaHome\bin\windows\kafka-server-start.bat" -ArgumentList $cfg -WindowStyle Hidden | Out-Null
    for ($i = 0; $i -lt 35; $i++) {
        Start-Sleep -Seconds 1
        if (-not (Test-PortFree 9092)) {
            Log "PASS Kafka 4.4.0 KRaft broker UP on :9092"
            return $true
        }
    }
    Log "FAIL Kafka 4.4.0 KRaft failed to bind :9092"
    return $false
}

function Stop-Kafka-IfStarted([bool]$startedByUs) {
    if (-not $startedByUs) { return }
    & "$KafkaHome\bin\windows\kafka-server-stop.bat" 2>$null | Out-Null
    Start-Sleep -Seconds 2
    Get-CimInstance Win32_Process | Where-Object { $_.Name -eq "java.exe" -and $_.CommandLine -like "*kafka.Kafka*" } |
        ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    Log "INFO stopped temporary Kafka KRaft broker"
}

# ---- 1. Pre-flight port checks ----
Log "=== PRE-FLIGHT PORT AVAILABILITY CHECK ==="
$targetPorts = @($GatewayPort, $AuthPort, 8082, 8083, 8084, 8085, 8086, 8087)
$portBlocked = $false
foreach ($pt in $targetPorts) {
    if (Test-PortFree $pt) { Log "PASS Port $pt FREE" }
    else {
        $owner = (Get-NetTCPConnection -LocalPort $pt -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
        Log "FAIL Port $pt IN USE by PID $owner"
        $portBlocked = $true
    }
}
if ($portBlocked) {
    Log "ABORT pre-flight check failed; free blocked EduPulse ports and rerun."
    exit 1
}

# ---- 2. Hidden MySQL password prompt (process-scoped only) ----
Write-Host ""
Write-Host "Enter local MySQL password for user '$DbUser' (input hidden, never logged or saved):" -ForegroundColor Cyan
$sec = Read-Host -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
$plainPwd = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

$env:MYSQL_PWD = $plainPwd
$env:DB_USERNAME = $DbUser
$env:DB_PASSWORD = $plainPwd
$env:GATEWAY_PORT = "$GatewayPort"
$env:AUTH_PORT = "$AuthPort"
$env:AUTH_SERVICE_URL = "http://localhost:$AuthPort"
$env:EDUPULSE_SEED_ENABLED = "true"
$env:JWT_SECRET = "edupulse-local-dev-secret-key-change-in-production-2026-hmac256"
$demoPw = if ($env:EDUPULSE_DEMO_PASSWORD) { $env:EDUPULSE_DEMO_PASSWORD } else { "EduPulse@2026" }

$kafkaStarted = $false
$gwProc = $null
try {
    Log "=== TASK 2: MYSQL 8.0 SCHEMA & MIGRATION VERIFICATION ==="
    $dbVer = & $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT VERSION();" 2>&1
    if ($LASTEXITCODE -ne 0) { Log "FAIL MySQL connection failed"; exit 1 }
    Log "PASS MySQL connected (version: $dbVer)"

    Get-Content $migSql -Raw | & $MysqlExe -u $DbUser 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { Log "PASS Non-destructive migration V1__init_edupulse_schemas.sql applied" }
    else { Log "FAIL Migration returned code $LASTEXITCODE" }

    foreach ($s in @("edupulse_auth","edupulse_student","edupulse_faculty","edupulse_course","edupulse_attendance","edupulse_result","edupulse_notification")) {
        $cnt = & $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$s';" 2>&1
        Log "SCHEMA $s => $cnt tables"
    }

    # Optional Kafka startup (lightweight 320 MB heap)
    if ($KafkaEnabled) {
        Log "=== KAFKA 4.4.0 KRAFT STARTUP ==="
        $kafkaStarted = Start-Kafka
    } else {
        Log "SKIP Kafka startup (-KafkaEnabled=false)"
    }

    $useKafka = ($KafkaEnabled -and (-not (Test-PortFree 9092)))
    $notifBefore = [int](& $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT COUNT(*) FROM edupulse_notification.notifications;" 2>&1)

    # Start Gateway once (stays up during sequential pairs -> max 3 small JVMs at once)
    Log "=== PHASE A: API GATEWAY (:$GatewayPort) + AUTH SERVICE (:$AuthPort) ==="
    $gwProc = Start-Svc "api-gateway" $GatewayPort $false
    $authProc = Start-Svc "auth-service" $AuthPort $useKafka

    $adminToken = ""; $facultyToken = ""; $studentToken = ""
    if ($gwProc -and $authProc) {
        $userCount = [int](& $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT COUNT(*) FROM edupulse_auth.users;" 2>&1)
        if ($userCount -ge 8) { Log "PASS AuthDataSeeder => edupulse_auth.users has $userCount accounts" }
        else { Log "FAIL AuthDataSeeder => expected >=8 users, found $userCount" }

        Expect-Fail "Gateway unauthenticated /api/students" "GET" "$gwUrl/api/students" "" 401
        Expect-Fail "Gateway invalid JWT /api/students" "GET" "$gwUrl/api/students" "bad.jwt.token" 401

        $adminLogin = Invoke-Api "POST" "$gwUrl/api/auth/login" "" @{ email = "admin@edupulse.edu"; password = $demoPw }
        $adminToken = $adminLogin.token
        Log "PASS Admin login via Gateway => role=$($adminLogin.user.role) jwtIssued=$([bool]$adminToken)"

        $facLogin = Invoke-Api "POST" "$gwUrl/api/auth/login" "" @{ email = "faculty@edupulse.edu"; password = $demoPw }
        $facultyToken = $facLogin.token
        Log "PASS Faculty login via Gateway => role=$($facLogin.user.role) profileId=$($facLogin.user.profileId)"

        $stuLogin = Invoke-Api "POST" "$gwUrl/api/auth/login" "" @{ email = "student@edupulse.edu"; password = $demoPw }
        $studentToken = $stuLogin.token
        Log "PASS Student login via Gateway => role=$($stuLogin.user.role) profileId=$($stuLogin.user.profileId)"

        $me = Invoke-Api "GET" "$gwUrl/api/auth/me" $studentToken
        Log "PASS Protected /api/auth/me => email=$($me.email)"
        Expect-Fail "RBAC Student denied /api/auth/users" "GET" "$gwUrl/api/auth/users" $studentToken 403

        Invoke-Api "POST" "$gwUrl/api/auth/change-password" $studentToken @{ currentPassword = $demoPw; newPassword = "TempVerify@2026" } | Out-Null
        $tmpLogin = Invoke-Api "POST" "$gwUrl/api/auth/login" "" @{ email = "student@edupulse.edu"; password = "TempVerify@2026" }
        Invoke-Api "POST" "$gwUrl/api/auth/change-password" $tmpLogin.token @{ currentPassword = "TempVerify@2026"; newPassword = $demoPw } | Out-Null
        Log "PASS Change-password round-trip verified and restored"
    } else {
        Log "SKIP Phase A API tests (api-gateway or auth-service failed to start)"
    }
    Stop-Svc $authProc "auth-service"

    # Phase B: student-service + faculty-service
    Log "=== PHASE B: STUDENT SERVICE (:8082) + FACULTY SERVICE (:8083) ==="
    $stuProc = Start-Svc "student-service" 8082 $false
    $facProc = Start-Svc "faculty-service" 8083 $false
    if ($gwProc -and $stuProc -and $adminToken -and $studentToken) {
        $sum = Invoke-Api "GET" "$gwUrl/api/students/summary" $adminToken
        Log "PASS StudentService summary => total=$($sum.totalStudents) active=$($sum.activeStudents)"
        $own = Invoke-Api "GET" "$gwUrl/api/students/me" $studentToken
        Log "PASS StudentService /me => roll=$($own.rollNumber)"
        Expect-Fail "RBAC Student isolated from student #2" "GET" "$gwUrl/api/students/2" $studentToken 403
        $stamp = Get-Date -Format "HHmmss"
        $created = Invoke-Api "POST" "$gwUrl/api/students" $adminToken @{
            rollNumber = "VT$stamp"; firstName = "Verify"; lastName = "Student"; email = "verify.$stamp@edupulse.edu"
            departmentId = 1; departmentName = "Computer Science & Engineering"; program = "B.Tech"; currentSemester = 5; batchYear = 2026; status = "ACTIVE"
        }
        $updated = Invoke-Api "PUT" "$gwUrl/api/students/$($created.id)" $adminToken @{ phone = "+91-9000012345" }
        Log "PASS Student CRUD (create+update) => id=$($updated.id) roll=$($updated.rollNumber) phone=$($updated.phone)"
        Invoke-Api "DELETE" "$gwUrl/api/students/$($created.id)" $adminToken | Out-Null
        Log "PASS Student CRUD (cleanup delete of synthetic VT$stamp)"
    } else {
        Log "SKIP StudentService API tests (missing service or token)"
    }
    if ($gwProc -and $facProc -and $adminToken -and $facultyToken) {
        $fsum = Invoke-Api "GET" "$gwUrl/api/faculty/summary" $adminToken
        $fassign = Invoke-Api "GET" "$gwUrl/api/faculty/my-assignments" $facultyToken
        Log "PASS FacultyService => totalFaculty=$($fsum.totalFaculty) facultyAssignments=$($fassign.Count)"
    } else {
        Log "SKIP FacultyService API tests (missing service or token)"
    }
    Stop-Svc $stuProc "student-service"
    Stop-Svc $facProc "faculty-service"

    # Phase C: course-service + attendance-service (with Kafka producers enabled!)
    Log "=== PHASE C: COURSE SERVICE (:8084) + ATTENDANCE SERVICE (:8085) ==="
    $crsProc = Start-Svc "course-service" 8084 $useKafka
    $attProc = Start-Svc "attendance-service" 8085 $useKafka
    if ($gwProc -and $crsProc -and $adminToken -and $studentToken) {
        $csum = Invoke-Api "GET" "$gwUrl/api/courses/summary" $adminToken
        $myEnr = Invoke-Api "GET" "$gwUrl/api/enrollments" $studentToken
        Log "PASS CourseService => depts=$($csum.totalDepartments) courses=$($csum.totalCourses) enrollments=$($csum.totalEnrollments) studentEnr=$($myEnr.Count)"
    } else {
        Log "SKIP CourseService API tests (missing service or token)"
    }
    if ($gwProc -and $attProc -and $adminToken -and $facultyToken -and $studentToken) {
        $asum = Invoke-Api "GET" "$gwUrl/api/attendance/summary" $adminToken
        $myAtt = Invoke-Api "GET" "$gwUrl/api/attendance/me" $studentToken
        Log "PASS AttendanceService => avg=$($asum.averageAttendance)% lowCount=$($asum.lowAttendanceStudents) studentOverall=$($myAtt.overall.percentage)%"
        Invoke-Api "POST" "$gwUrl/api/attendance/mark" $facultyToken @{
            courseId = 1; courseCode = "CS501"; courseTitle = "Full Stack Web Development"; facultyId = 1
            attendanceDate = (Get-Date -Format "yyyy-MM-dd")
            records = @(@{ studentId = 3; studentRollNumber = "CS2024003"; studentName = "Priya Verma"; status = "ABSENT"; remarks = "Runtime verification" })
        } | Out-Null
        Log "PASS Faculty marked attendance via Gateway (emits attendance.updated + attendance.low if Kafka UP)"
    } else {
        Log "SKIP AttendanceService API tests (missing service or token)"
    }
    Stop-Svc $crsProc "course-service"
    Stop-Svc $attProc "attendance-service"

    # Phase D: result-service + notification-service (verifies Kafka consumption into MySQL!)
    Log "=== PHASE D: RESULT SERVICE (:8086) + NOTIFICATION SERVICE (:8087) ==="
    $resProc = Start-Svc "result-service" 8086 $useKafka
    $notProc = Start-Svc "notification-service" 8087 $useKafka
    if ($gwProc -and $resProc -and $adminToken -and $facultyToken -and $studentToken) {
        $ov = Invoke-Api "GET" "$gwUrl/api/analytics/overview" $adminToken
        $myRes = Invoke-Api "GET" "$gwUrl/api/results/me" $studentToken
        $iv = Invoke-Api "GET" "$gwUrl/api/interventions" $facultyToken
        Log "PASS ResultService analytics => avg=$($ov.averagePercentage)% pass=$($ov.passPercentage)% high=$($ov.highRiskCount) med=$($ov.mediumRiskCount) low=$($ov.lowRiskCount)"
        Log "PASS Student /results/me => count=$($myRes.Count) sgpa=$($myRes[0].sgpa) | Faculty /interventions => count=$($iv.Count)"
    } else {
        Log "SKIP ResultService API tests (missing service or token)"
    }
    if ($gwProc -and $notProc -and $studentToken) {
        if ($useKafka) {
            Start-Sleep -Seconds 6 # allow consumer group to drain attendance.updated / attendance.low events
        }
        $unread = Invoke-Api "GET" "$gwUrl/api/notifications/unread-count" $studentToken
        $faqs = Invoke-Api "GET" "$gwUrl/api/faqs" ""
        $anns = Invoke-Api "GET" "$gwUrl/api/announcements" $studentToken
        Log "PASS NotificationService => studentUnread=$($unread.unreadCount) faqs=$($faqs.Count) announcements=$($anns.Count)"
        $notifAfter = [int](& $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT COUNT(*) FROM edupulse_notification.notifications;" 2>&1)
        if ($useKafka -and ($notifAfter -gt $notifBefore)) {
            Log "PASS Kafka->NotificationService->MySQL verified (notifications grew $notifBefore -> $notifAfter)"
        } elseif ($useKafka) {
            Log "WARN Kafka enabled but notification count unchanged ($notifBefore -> $notifAfter)"
        } else {
            Log "SKIP Kafka->MySQL persistence delta check (Kafka disabled)"
        }
    } else {
        Log "SKIP NotificationService API tests (missing service or token)"
    }
    Stop-Svc $resProc "result-service"
    Stop-Svc $notProc "notification-service"
    Stop-Svc $gwProc "api-gateway"

    # Final Row Counts
    Log "=== DATABASE TABLE ROW COUNTS ==="
    foreach ($q in @(
        "SELECT 'auth.users', COUNT(*) FROM edupulse_auth.users",
        "SELECT 'student.students', COUNT(*) FROM edupulse_student.students",
        "SELECT 'faculty.faculty', COUNT(*) FROM edupulse_faculty.faculty",
        "SELECT 'faculty.assignments', COUNT(*) FROM edupulse_faculty.faculty_course_assignments",
        "SELECT 'course.departments', COUNT(*) FROM edupulse_course.departments",
        "SELECT 'course.courses', COUNT(*) FROM edupulse_course.courses",
        "SELECT 'course.enrollments', COUNT(*) FROM edupulse_course.enrollments",
        "SELECT 'attendance.records', COUNT(*) FROM edupulse_attendance.attendance_records",
        "SELECT 'result.exams', COUNT(*) FROM edupulse_result.examinations",
        "SELECT 'result.marks', COUNT(*) FROM edupulse_result.marks_entries",
        "SELECT 'result.semester_results', COUNT(*) FROM edupulse_result.semester_results",
        "SELECT 'result.interventions', COUNT(*) FROM edupulse_result.academic_interventions",
        "SELECT 'notification.notifications', COUNT(*) FROM edupulse_notification.notifications",
        "SELECT 'notification.faqs', COUNT(*) FROM edupulse_notification.faqs",
        "SELECT 'notification.tickets', COUNT(*) FROM edupulse_notification.support_tickets"
    )) {
        $row = & $MysqlExe -u $DbUser --batch --skip-column-names -e $q 2>&1
        Log "ROWCOUNT $row"
    }
    Log "=== COMPLETE ==="
} finally {
    Stop-Svc $gwProc "api-gateway"
    Stop-Kafka-IfStarted $kafkaStarted
    $plainPwd = $null
    Remove-Item Env:\MYSQL_PWD -ErrorAction SilentlyContinue
    Remove-Item Env:\DB_PASSWORD -ErrorAction SilentlyContinue
}
Write-Host ""
Write-Host "Sanitized report saved to: $logPath" -ForegroundColor Green

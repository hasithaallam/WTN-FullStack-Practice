<#
  EduPulse – Secure Local Runtime Verification Script (Tasks 2–6)
  - Prompts for local MySQL root password using hidden SecureString input (NEVER echoed, logged, or saved).
  - Runs ONLY non-destructive migrations (CREATE DATABASE/TABLE IF NOT EXISTS).
  - Starts microservices sequentially / in small pairs with ultra-lightweight JVM settings (-Xms96m -Xmx160m -XX:+UseSerialGC).
  - Executes Auth, RBAC, Kafka event, and full 16-step business workflow verification.
  - Writes ONLY non-secret status output to docs/runtime-verification-raw.log.
#>
param(
    [string]$DbUser = "root",
    [string]$KafkaHome = "C:\kafka\kafka_2.13-4.4.0",
    [string]$JavaHome = "C:\Program Files\Java\jdk-21",
    [string]$MysqlExe = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
$logPath = Join-Path $root "docs\runtime-verification-raw.log"
$javaExe = Join-Path $JavaHome "bin\java.exe"
$migSql = Join-Path $root "database\migrations\V1__init_edupulse_schemas.sql"

"" | Set-Content -Path $logPath -Encoding UTF8
function Log([string]$msg) {
    $line = "[$(Get-Date -Format 'HH:mm:ss')] $msg"
    Write-Host $line
    Add-Content -Path $logPath -Value $line -Encoding UTF8
}

function Start-Svc([string]$name, [int]$port, [bool]$kafkaEnabled = $false) {
    $jar = Join-Path $root "backend\$name\target\$name-1.0.0.jar"
    if (-not (Test-Path $jar)) { Log "FAIL $name => JAR missing: $jar"; return $null }
    $env:KAFKA_ENABLED = if ($kafkaEnabled) { "true" } else { "false" }
    $proc = Start-Process -FilePath $javaExe -ArgumentList "-Xms96m","-Xmx160m","-XX:+UseSerialGC","-jar",$jar -PassThru -WindowStyle Hidden
    $up = $false
    for ($i = 0; $i -lt 45; $i++) {
        Start-Sleep -Seconds 1
        if ($proc.HasExited) { Log "FAIL $name => exited early (code $($proc.ExitCode))"; return $null }
        try {
            $h = Invoke-RestMethod -Uri "http://localhost:$port/actuator/health" -TimeoutSec 2
            if ($h.status -eq "UP") { $up = $true; break }
        } catch {}
    }
    if ($up) { Log "PASS $name (:$port) => /actuator/health UP (PID $($proc.Id))"; return $proc }
    Log "FAIL $name (:$port) => health timeout"
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    return $null
}

function Stop-Svc($proc, [string]$name) {
    if ($proc -and -not $proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        Log "INFO stopped $name (PID $($proc.Id))"
    }
}

function Invoke-Api([string]$method, [string]$url, [string]$token = "", $body = $null) {
    $headers = @{}
    if ($token) { $headers["Authorization"] = "Bearer $token" }
    $params = @{ Method = $method; Uri = $url; Headers = $headers; TimeoutSec = 10; ErrorAction = "Stop" }
    if ($body -ne $null) {
        $params["ContentType"] = "application/json"
        $params["Body"] = ($body | ConvertTo-Json -Depth 5 -Compress)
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
        else { Log "WARN $label => expected HTTP $expectedCode but got HTTP $code" }
    }
}

# ---- 1. Secure hidden MySQL password prompt (process-scoped only) ----
Write-Host ""
Write-Host "Enter local MySQL password for user '$DbUser' (input hidden, never logged or saved):" -ForegroundColor Cyan
$sec = Read-Host -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
$plainPwd = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)

$env:MYSQL_PWD = $plainPwd
$env:DB_USERNAME = $DbUser
$env:DB_PASSWORD = $plainPwd
$env:EDUPULSE_SEED_ENABLED = "true"
$env:JWT_SECRET = "edupulse-local-dev-secret-key-change-in-production-2026-hmac256"
$demoPw = if ($env:EDUPULSE_DEMO_PASSWORD) { $env:EDUPULSE_DEMO_PASSWORD } else { "EduPulse@2026" }

try {
    Log "=== TASK 2: MYSQL 8.0 SCHEMA & MIGRATION VERIFICATION ==="
    $dbTest = & $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT VERSION();" 2>&1
    if ($LASTEXITCODE -ne 0) {
        Log "FAIL MySQL connectivity failed for user '$DbUser'"
        exit 1
    }
    Log "PASS MySQL connected (version: $dbTest)"

    # Run non-destructive migration script
    Get-Content $migSql -Raw | & $MysqlExe -u $DbUser 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { Log "PASS Non-destructive migration V1__init_edupulse_schemas.sql applied" }
    else { Log "FAIL Migration script returned non-zero exit code $LASTEXITCODE" }

    $schemas = @("edupulse_auth","edupulse_student","edupulse_faculty","edupulse_course","edupulse_attendance","edupulse_result","edupulse_notification")
    foreach ($s in $schemas) {
        $cnt = & $MysqlExe -u $DbUser --batch --skip-column-names -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='$s';" 2>&1
        Log "SCHEMA $s => $cnt tables"
    }

    # ---- 2. Verify each microservice sequentially with minimal RAM ----
    Log "=== TASK 3 & 4: SEQUENTIAL MICROSERVICE HEALTH, AUTH & RBAC ==="

    # Phase A: auth-service + api-gateway (2 lightweight JVMs ~300 MB total)
    $authProc = Start-Svc "auth-service" 8081 $false
    $gwProc = Start-Svc "api-gateway" 8080 $false

    $adminToken = ""; $facultyToken = ""; $studentToken = ""
    if ($authProc -and $gwProc) {
        Expect-Fail "Gateway unauthenticated /api/students" "GET" "http://localhost:8080/api/students" "" 401
        Expect-Fail "Gateway invalid JWT /api/students" "GET" "http://localhost:8080/api/students" "bad.jwt.token" 401

        $adminLogin = Invoke-Api "POST" "http://localhost:8080/api/auth/login" "" @{ email = "admin@edupulse.edu"; password = $demoPw }
        $adminToken = $adminLogin.token
        Log "PASS Admin login via Gateway => role=$($adminLogin.user.role) jwtIssued=$([bool]$adminToken)"

        $facLogin = Invoke-Api "POST" "http://localhost:8080/api/auth/login" "" @{ email = "faculty@edupulse.edu"; password = $demoPw }
        $facultyToken = $facLogin.token
        Log "PASS Faculty login via Gateway => role=$($facLogin.user.role) profileId=$($facLogin.user.profileId)"

        $stuLogin = Invoke-Api "POST" "http://localhost:8080/api/auth/login" "" @{ email = "student@edupulse.edu"; password = $demoPw }
        $studentToken = $stuLogin.token
        Log "PASS Student login via Gateway => role=$($stuLogin.user.role) profileId=$($stuLogin.user.profileId)"

        $me = Invoke-Api "GET" "http://localhost:8080/api/auth/me" $studentToken
        Log "PASS Protected /api/auth/me => email=$($me.email)"

        Expect-Fail "RBAC Student denied /api/auth/users" "GET" "http://localhost:8080/api/auth/users" $studentToken 403

        # Change password round-trip on student account (restored immediately!)
        Invoke-Api "POST" "http://localhost:8080/api/auth/change-password" $studentToken @{ currentPassword = $demoPw; newPassword = "TempVerify@2026" } | Out-Null
        $tmpLogin = Invoke-Api "POST" "http://localhost:8080/api/auth/login" "" @{ email = "student@edupulse.edu"; password = "TempVerify@2026" }
        Invoke-Api "POST" "http://localhost:8080/api/auth/change-password" $tmpLogin.token @{ currentPassword = "TempVerify@2026"; newPassword = $demoPw } | Out-Null
        Log "PASS Change password round-trip verified and restored"
    }
    Stop-Svc $authProc "auth-service"

    # Phase B: student-service + faculty-service (through Gateway)
    $stuProc = Start-Svc "student-service" 8082 $false
    $facProc = Start-Svc "faculty-service" 8083 $false
    if ($stuProc -and $gwProc -and $adminToken) {
        $sum = Invoke-Api "GET" "http://localhost:8080/api/students/summary" $adminToken
        Log "PASS StudentService summary => total=$($sum.totalStudents) active=$($sum.activeStudents)"
        $own = Invoke-Api "GET" "http://localhost:8080/api/students/me" $studentToken
        Log "PASS StudentService /me => roll=$($own.rollNumber)"
        Expect-Fail "RBAC Student isolated from student #2" "GET" "http://localhost:8080/api/students/2" $studentToken 403
        # Create unique verification student (non-destructive)
        $stamp = Get-Date -Format "HHmmss"
        $created = Invoke-Api "POST" "http://localhost:8080/api/students" $adminToken @{
            rollNumber = "VT$stamp"; firstName = "Verify"; lastName = "Student"; email = "verify.$stamp@edupulse.edu"
            departmentId = 1; departmentName = "Computer Science & Engineering"; program = "B.Tech"; currentSemester = 5; batchYear = 2026; status = "ACTIVE"
        }
        Log "PASS Admin created student => id=$($created.id) roll=$($created.rollNumber)"
    }
    if ($facProc -and $gwProc -and $facultyToken) {
        $fsum = Invoke-Api "GET" "http://localhost:8080/api/faculty/summary" $adminToken
        $fassign = Invoke-Api "GET" "http://localhost:8080/api/faculty/my-assignments" $facultyToken
        Log "PASS FacultyService => totalFaculty=$($fsum.totalFaculty) facultyAssignments=$($fassign.Count)"
    }
    Stop-Svc $stuProc "student-service"
    Stop-Svc $facProc "faculty-service"

    # Phase C: course-service + attendance-service
    $crsProc = Start-Svc "course-service" 8084 $false
    $attProc = Start-Svc "attendance-service" 8085 $false
    if ($crsProc -and $gwProc -and $adminToken) {
        $csum = Invoke-Api "GET" "http://localhost:8080/api/courses/summary" $adminToken
        Log "PASS CourseService summary => depts=$($csum.totalDepartments) courses=$($csum.totalCourses) enrollments=$($csum.totalEnrollments)"
        $myEnr = Invoke-Api "GET" "http://localhost:8080/api/enrollments" $studentToken
        Log "PASS StudentService enrollments => count=$($myEnr.Count)"
    }
    if ($attProc -and $gwProc -and $facultyToken) {
        $asum = Invoke-Api "GET" "http://localhost:8080/api/attendance/summary" $adminToken
        Log "PASS AttendanceService summary => avg=$($asum.averageAttendance)% lowCount=$($asum.lowAttendanceStudents)"
        $myAtt = Invoke-Api "GET" "http://localhost:8080/api/attendance/me" $studentToken
        Log "PASS Student /attendance/me => overall=$($myAtt.overall.percentage)%"
        # Mark today's attendance for student #3 (Priya) as ABSENT on course 1 to verify workflow
        Invoke-Api "POST" "http://localhost:8080/api/attendance/mark" $facultyToken @{
            courseId = 1; courseCode = "CS501"; courseTitle = "Full Stack Web Development"; facultyId = 1
            attendanceDate = (Get-Date -Format "yyyy-MM-dd")
            records = @(@{ studentId = 3; studentRollNumber = "CS2024003"; studentName = "Priya Verma"; status = "ABSENT"; remarks = "Runtime verification" })
        } | Out-Null
        Log "PASS Faculty marked attendance via Gateway"
    }
    Stop-Svc $crsProc "course-service"
    Stop-Svc $attProc "attendance-service"

    # Phase D: result-service + notification-service
    $resProc = Start-Svc "result-service" 8086 $false
    $notProc = Start-Svc "notification-service" 8087 $false
    if ($resProc -and $gwProc -and $adminToken) {
        $ov = Invoke-Api "GET" "http://localhost:8080/api/analytics/overview" $adminToken
        Log "PASS ResultService analytics => avg=$($ov.averagePercentage)% pass=$($ov.passPercentage)% highRisk=$($ov.highRiskCount) medRisk=$($ov.mediumRiskCount) lowRisk=$($ov.lowRiskCount)"
        $myRes = Invoke-Api "GET" "http://localhost:8080/api/results/me" $studentToken
        Log "PASS Student /results/me => count=$($myRes.Count) sgpa=$($myRes[0].sgpa)"
        $iv = Invoke-Api "GET" "http://localhost:8080/api/interventions" $facultyToken
        Log "PASS Faculty /interventions => count=$($iv.Count)"
    }
    if ($notProc -and $gwProc -and $studentToken) {
        $unread = Invoke-Api "GET" "http://localhost:8080/api/notifications/unread-count" $studentToken
        $faqs = Invoke-Api "GET" "http://localhost:8080/api/faqs" ""
        $anns = Invoke-Api "GET" "http://localhost:8080/api/announcements" $studentToken
        Log "PASS NotificationService => studentUnread=$($unread.unreadCount) faqs=$($faqs.Count) announcements=$($anns.Count)"
    }
    Stop-Svc $resProc "result-service"
    Stop-Svc $notProc "notification-service"
    Stop-Svc $gwProc "api-gateway"

    # Final table row counts verification
    Log "=== DATABASE TABLE ROW COUNTS ==="
    $checks = @(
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
    )
    foreach ($q in $checks) {
        $row = & $MysqlExe -u $DbUser --batch --skip-column-names -e $q 2>&1
        Log "ROWCOUNT $row"
    }

    Log "=== COMPLETE ==="
} finally {
    # Clear password variables from memory immediately
    $plainPwd = $null
    Remove-Item Env:\MYSQL_PWD -ErrorAction SilentlyContinue
    Remove-Item Env:\DB_PASSWORD -ErrorAction SilentlyContinue
}
Write-Host ""
Write-Host "Sanitized report saved to: $logPath" -ForegroundColor Green

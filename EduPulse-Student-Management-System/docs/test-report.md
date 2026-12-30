# EduPulse Automated Test & Runtime Verification Report

**Date:** 2026-12-30  
**Branch:** `edupulse-capstone`  
**Java / Node:** JDK `21.0.9` LTS / Node `v22.13.1` / npm `10.9.2`  
**Framework:** Spring Boot `4.0.11`, Spring Cloud `2025.1.6`, React `18.3.1`, Vite `6.4.6`

## 1. Backend Multi-Module Build (`mvn clean package`)
- **Status:** `BUILD SUCCESS` (10 / 10 modules, `01:22 min`)
- **Packaged executable JARs:**
  - `auth-service-1.0.0.jar`, `student-service-1.0.0.jar`, `faculty-service-1.0.0.jar`, `course-service-1.0.0.jar`, `attendance-service-1.0.0.jar`, `result-service-1.0.0.jar`, `notification-service-1.0.0.jar`, `api-gateway-1.0.0.jar`

## 2. Backend Unit Tests (JUnit 5 + Mockito) — 24 / 24 PASSED
| Service | Test Class | Run | Passed | Failed |
|---|---|---:|---:|---:|
| `auth-service` | `AuthServiceTest` | 4 | 4 | 0 |
| `student-service` | `StudentServiceTest` | 2 | 2 | 0 |
| `faculty-service` | `FacultyControllerTest` | 4 | 4 | 0 |
| `course-service` | `CourseControllerTest` | 4 | 4 | 0 |
| `attendance-service` | `AttendanceServiceTest` | 2 | 2 | 0 |
| `result-service` | `ResultServiceTest` | 3 | 3 | 0 |
| `notification-service` | `NotificationKafkaConsumerTest` | 1 | 1 | 0 |
| `api-gateway` | `JwtGatewayFilterTest` | 4 | 4 | 0 |
| **Total** | | **24** | **24** | **0** |

## 3. Frontend Build & Tests
- **TypeScript + Vite Production Build (`npm run build`):** `PASS` (`2085 modules transformed`, `dist/assets/index-BNudmSvZ.js`)
- **Vitest + React Testing Library (`npm test`):** `2 / 2 PASSED` (`src/__tests__/App.test.tsx`)

## 4. Live Runtime Smoke Verification
- **API Gateway (`api-gateway-1.0.0.jar` on `GATEWAY_PORT=18080`):**
  - `/actuator/health` → `UP`
  - Unauthenticated `GET /api/students` → HTTP `401` (`Content-Length: 181` bytes JSON body)
  - Invalid JWT `GET /api/students` → HTTP `401`
  - *(Tested on port `18080` because an external process PID `26780` (`com.edupulse.api_gateway.ApiGatewayApplication`) was already bound to port `8080` and left untouched.)*
- **Apache Kafka `4.4.0` (KRaft mode on `localhost:9092`, `-Xmx320M -Xms160M`):**
  - Broker started and bound to `:9092` (`KAFKA_9092_UP=True`)
  - All 8 EduPulse topics created & verified via `kafka-topics.bat --list`:
    `edupulse.student.registered`, `edupulse.enrollment.completed`, `edupulse.attendance.updated`, `edupulse.attendance.low`, `edupulse.marks.published`, `edupulse.result.announced`, `edupulse.intervention.created`, `edupulse.announcement.published`
  - End-to-end console producer/consumer round-trip verified on `edupulse.attendance.updated`:
    `{"eventId":"smoke-1","topic":"edupulse.attendance.updated","title":"Smoke Test","category":"ATTENDANCE_UPDATE"}`
- **MySQL 8.0 (`127.0.0.1:3306`):** Running and reachable. Full DB-backed microservice E2E run is automated via `scripts/verify-runtime.ps1` using a hidden terminal password prompt (`Read-Host -AsSecureString`).

## 5. Remaining Local Verification Step
Run the following in your local PowerShell window to complete the MySQL-backed 16-step live workflow verification (your password is never echoed, logged, or committed):
```powershell
cd EduPulse-Student-Management-System
.\scripts\verify-runtime.ps1
```

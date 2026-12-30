# EduPulse Automated Test & Build Report

**Date:** 2026-12-30  
**Branch:** `edupulse-capstone`  
**Java / Node:** JDK `21.0.9` LTS / Node `v22.13.1`  
**Framework:** Spring Boot `4.0.11`, Spring Cloud `2025.1.6`, React `18.3.1`, Vite `6.4.6`

## 1. Backend Multi-Module Build (`mvn clean package`)
- **Status:** `BUILD SUCCESS` (10 / 10 modules)
- **Packaged executable JARs:**
  - `auth-service-1.0.0.jar`
  - `student-service-1.0.0.jar`
  - `faculty-service-1.0.0.jar`
  - `course-service-1.0.0.jar`
  - `attendance-service-1.0.0.jar`
  - `result-service-1.0.0.jar`
  - `notification-service-1.0.0.jar`
  - `api-gateway-1.0.0.jar`

## 2. Backend Unit Tests (JUnit 5 + Mockito)
| Service | Test Class | Run | Passed | Failed |
|---|---|---:|---:|---:|
| `auth-service` | `AuthServiceTest` | 4 | 4 | 0 |
| `student-service` | `StudentServiceTest` | 2 | 2 | 0 |
| `attendance-service` | `AttendanceServiceTest` | 2 | 2 | 0 |
| `result-service` | `ResultServiceTest` | 3 | 3 | 0 |
| `notification-service` | `NotificationKafkaConsumerTest` | 1 | 1 | 0 |
| **Total** | | **12** | **12** | **0** |

## 3. Frontend Build & Tests
- **TypeScript + Vite Production Build (`npm run build`):** `PASS` (`2085 modules transformed`, `dist/assets/index-BNudmSvZ.js`)
- **Vitest + React Testing Library (`npm test`):** `2 / 2 PASSED` (`src/__tests__/App.test.tsx`)

## 4. Runtime Smoke Verification
- **MySQL 8.0 (`127.0.0.1:3306`):** Running and reachable. *(Schema initialization & live DB service startup require user-supplied local MySQL password; no password guessing performed.)*
- **Apache Kafka (`C:\kafka\kafka_2.13-4.4.0`):** Installed locally (not running on `:9092` during build; `scripts/start-kafka.ps1` provided).
- **API Gateway (`api-gateway-1.0.0.jar`):** Live health & unauthenticated JWT rejection check verified during final delivery.

## 5. Known Gaps / Not Yet Live-Executed
- End-to-end live HTTP + MySQL + Kafka integration test against all 8 running JVMs requires the user's local MySQL password (`$env:DB_PASSWORD`) and starting Kafka (`scripts/start-kafka.ps1`).
- Dedicated `MockMvc` slice tests for all 8 controllers and live Postman/Newman run can be added as a follow-up.

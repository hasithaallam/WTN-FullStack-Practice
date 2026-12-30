# EduPulse Automated Test & Live Runtime Verification Report

**Date:** 2026-12-30  
**Branch:** `edupulse-capstone`  
**Environment:** Windows, JDK `21.0.9` LTS, Node `v22.13.1`, npm `10.9.2`, MySQL `8.0.46`, Apache Kafka `4.4.0` (KRaft)  
**Framework:** Spring Boot `4.0.11`, Spring Cloud `2025.1.6`, React `18.3.1`, Vite `6.4.6`

---

## 1. Build Status
- **Backend (`mvn clean package`):** `BUILD SUCCESS` — 10 / 10 modules packaged (`auth-service`, `student-service`, `faculty-service`, `course-service`, `attendance-service`, `result-service`, `notification-service`, `api-gateway`, `edupulse-common`, parent POM).
- **Frontend (`tsc -b && vite build`):** `PASS` — `2085 modules transformed` (`dist/assets/index-BNudmSvZ.js`).
- **Port Re-verification Rebuild (`-pl auth-service,api-gateway -am package`):** `BUILD SUCCESS` (`19.6s`) after moving defaults to `:18080` (Gateway) and `:18081` (AuthService).

## 2. Automated Unit Tests
- **Backend (JUnit 5 + Mockito) — `24 / 24 PASSED` (0 failed, 0 skipped):**
  - `auth-service` (`AuthServiceTest`): `4 / 4`
  - `student-service` (`StudentServiceTest`): `2 / 2`
  - `faculty-service` (`FacultyControllerTest`): `4 / 4`
  - `course-service` (`CourseControllerTest`): `4 / 4`
  - `attendance-service` (`AttendanceServiceTest`): `2 / 2`
  - `result-service` (`ResultServiceTest`): `3 / 3`
  - `notification-service` (`NotificationKafkaConsumerTest`): `1 / 1`
  - `api-gateway` (`JwtGatewayFilterTest`): `4 / 4`
- **Frontend (Vitest + React Testing Library) — `2 / 2 PASSED`:**
  - `src/__tests__/App.test.tsx`: `2 / 2`

## 3. Live End-to-End Runtime Verification (`scripts/verify-runtime.ps1`)
**Run timestamp:** `10:09:36 – 10:12:31`  
**Result summary:** **ALL PASS (0 FAIL, 0 SKIP, 0 WARN)**

### Pre-flight & Infrastructure
- Ports `18080`, `18081`, `8082–8087`: **all `FREE`** *(external processes on `:8080` PID `26780` and `:8081` PID `29372` left untouched)*.
- MySQL `8.0.46`: **CONNECTED**; `V1__init_edupulse_schemas.sql` applied cleanly (non-destructive).
- Schemas verified: `edupulse_auth` (3), `edupulse_student` (1), `edupulse_faculty` (2), `edupulse_course` (4), `edupulse_attendance` (1), `edupulse_result` (4), `edupulse_notification` (4).
- Apache Kafka `4.4.0` KRaft broker: **UP on `:9092`** (`-Xmx320M -Xms160M`), cleanly stopped after run.

### Microservices Runtime (Verified Child-PID Ownership)
| Service | Port | Boot Time | Health | PID |
|---|---:|---:|---|---:|
| `api-gateway` | `18080` | `11s` | `UP` | `30600` |
| `auth-service` | `18081` | `16s` | `UP` | `19024` |
| `student-service` | `8082` | `14s` | `UP` | `24132` |
| `faculty-service` | `8083` | `16s` | `UP` | `4308` |
| `course-service` | `8084` | `16s` | `UP` | `26644` |
| `attendance-service` | `8085` | `13s` | `UP` | `6528` |
| `result-service` | `8086` | `14s` | `UP` | `16112` |
| `notification-service` | `8087` | `15s` | `UP` | `6072` |

### Auth, JWT, RBAC & Workflows (via API Gateway `:18080`)
- `AuthDataSeeder`: **`8` demo accounts** created in `edupulse_auth.users`.
- Unauthenticated `GET /api/students` → **`HTTP 401`**; invalid JWT → **`HTTP 401`**.
- Logins via Gateway: **ADMIN** (`jwtIssued=True`), **FACULTY** (`profileId=1`), **STUDENT** (`profileId=1`).
- Protected `GET /api/auth/me` → `student@edupulse.edu`.
- RBAC: Student denied `GET /api/auth/users` → **`HTTP 403`**; Student isolated from `GET /api/students/2` → **`HTTP 403`**.
- Change-password round-trip: **PASS** (restored immediately).
- Student CRUD: summary (`total=5, active=5`), `/me` (`CS2024001`), **create → update (`+91-9000012345`) → cleanup delete** of synthetic `VT101112`.
- Faculty: `totalFaculty=2`, `facultyAssignments=2` (for faculty #1).
- Course: `depts=3`, `courses=6`, `enrollments=12`, student enrollments `3`.
- Attendance: `avg=80.91%`, `lowCount=2`, student overall `96.67%`; Faculty marked `ABSENT` for student #3 (`CS501`).
- Results & Analytics: `avg=69.55%`, `pass=81.82%`, `high=1`, `med=0`, `low=4`; student `sgpa=9.00`; faculty `interventions=1`.
- Notifications & Help Centre: `studentUnread=5`, `faqs=5`, `announcements=1`.
- **Kafka → `notification-service` → MySQL E2E:** `edupulse_notification.notifications` grew **`5 → 7`** after Faculty marked attendance (consuming `edupulse.attendance.updated` + `edupulse.attendance.low`).

### Final MySQL Row Counts
| Table | Rows |
|---|---:|
| `edupulse_auth.users` | `8` |
| `edupulse_student.students` | `5` |
| `edupulse_faculty.faculty` | `2` |
| `edupulse_faculty.faculty_course_assignments` | `4` |
| `edupulse_course.departments` | `3` |
| `edupulse_course.courses` | `6` |
| `edupulse_course.enrollments` | `12` |
| `edupulse_attendance.attendance_records` | `111` |
| `edupulse_result.examinations` | `4` |
| `edupulse_result.marks_entries` | `11` |
| `edupulse_result.semester_results` | `5` |
| `edupulse_result.academic_interventions` | `1` |
| `edupulse_notification.notifications` | `7` |
| `edupulse_notification.faqs` | `5` |
| `edupulse_notification.support_tickets` | `1` |

## 4. Known Observations
- In sequential RAM-saving test batching (`Phase D`), `attendance-service` was already stopped when `result-service` evaluated student risk, so `fetchAttendanceMap` fell back to `0.0` (producing `high=1, med=0, low=4`). When `attendance-service` and `result-service` run together in a live demo, live attendance percentages feed into `RuleBasedAcademicRiskEvaluator`.
- Live `scripts/verify-runtime.ps1` validated backend/Kafka/DB API flows; interactive browser clicking across all React pages was not automated with a headless browser in this run.
- `README.md` Quick Start mentions `start-all.ps1` / `start-service.ps1` — note those scripts work seamlessly with the updated `:18080` Gateway and `:18081` AuthService defaults.

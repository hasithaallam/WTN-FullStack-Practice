# EduPulse – Intelligent Student Success & Academic Management Platform

A production-style full-stack **Wipro TalentNext Capstone Project** built with **React + TypeScript + Vite + Tailwind CSS**, **Java 21 + Spring Boot 4.0.11 + Spring Cloud Gateway 2025.1.6**, **MySQL 8.0**, and **Apache Kafka (KRaft mode)**.

---

## Key Capabilities

- **3 Role-Based Portals:** `ADMIN`, `FACULTY`, `STUDENT` with backend-enforced RBAC and strict student data isolation.
- **8 Independent Services:** `api-gateway`, `auth-service`, `student-service`, `faculty-service`, `course-service`, `attendance-service`, `result-service`, `notification-service` (+ shared `edupulse-common`).
- **Real Academic Workflows:** Registration & login, student/faculty/department/semester/course CRUD, duplicate-prevented course enrollment, daily attendance (`PRESENT`/`ABSENT`/`LATE`), internal & external marks validation, automatic grade/SGPA calculation, result publication.
- **Rule-Based Academic Risk Engine (`RULE_BASED_V1`):** Transparent deterministic scoring engine (explicitly **not** a trained ML model) analyzing attendance %, marks %, failed courses, and internal-vs-external gap to classify `LOW` / `MEDIUM` / `HIGH` risk with human-readable reasons.
- **Faculty Intervention Workflow:** Create counselling/action plans, track status (`OPEN` → `IN_PROGRESS` → `FOLLOW_UP` → `RESOLVED`), and compare baseline vs current metrics.
- **Event-Driven Kafka Notifications:** 8 topics for registration, enrollment, attendance updates, low-attendance alerts, marks published, results announced, interventions, and announcements — consumed into the live Notification Centre with unread badge.
- **Help Centre:** Searchable FAQs and support ticket tracking with Admin status management.

---

## Microservices & Port Map

| Service | Port | MySQL Schema | Responsibility |
|---|---:|---|---|
| `api-gateway` | `18080` | — | Centralized routing, JWT validation, CORS, spoof-header stripping |
| `auth-service` | `18081` | `edupulse_auth` | Registration, login, JWT, BCrypt, forgot/reset/change password, user mgmt |
| `student-service` | `8082` | `edupulse_student` | Student CRUD, profiles, status, search/filter/pagination, self-update |
| `faculty-service` | `8083` | `edupulse_faculty` | Faculty CRUD, department mapping, faculty–course assignments |
| `course-service` | `8084` | `edupulse_course` | Departments, semesters, courses, enrollments & capacity checks |
| `attendance-service` | `8085` | `edupulse_attendance` | Bulk attendance marking, % calculation, low-attendance Kafka alerts |
| `result-service` | `8086` | `edupulse_result` | Exams, marks, grades, SGPA, risk engine, interventions, analytics |
| `notification-service` | `8087` | `edupulse_notification` | Kafka consumer, notifications, announcements, FAQs, support tickets |

---

## Quick Start (Windows, 8 GB RAM Friendly)

### 1. Environment Variables
Copy `.env.example` to `.env` (never commit `.env`!). Provide your local MySQL password via environment variable:
```powershell
$env:DB_PASSWORD="YOUR_LOCAL_MYSQL_PASSWORD"
$env:JWT_SECRET="replace-with-a-random-32plus-char-secret"
```

### 2. Initialize MySQL 8.0 Schemas
Run the non-destructive migration script once in MySQL Workbench or CLI:
```sql
source database/migrations/V1__init_edupulse_schemas.sql;
```
Demo seed records populate automatically on first startup when `EDUPULSE_SEED_ENABLED=true`.

### 3. (Optional) Start Apache Kafka in KRaft Mode
```powershell
.\scripts\start-kafka.ps1
```
*(If Kafka is temporarily stopped, producers log a warning and degrade gracefully without crashing core REST workflows.)*

### 4. Build & Test Backend
```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
mvn -f backend\pom.xml clean package
```

### 5. Start Microservices
Launch individual services (low memory) or all at once:
```powershell
# Individual service
.\scripts\start-service.ps1 -Service auth-service -DbPassword $env:DB_PASSWORD

# Or full stack (tuned to 128m-256m heap + SerialGC per JVM)
.\scripts\start-all.ps1 -DbPassword $env:DB_PASSWORD
```

### 6. Start React Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**

### Demo Accounts (Seeded Locally)
Set `EDUPULSE_DEMO_PASSWORD` before first startup (local dev default fallback: `EduPulse@2026`):
- **Admin:** `admin@edupulse.edu`
- **Faculty:** `faculty@edupulse.edu`
- **Student:** `student@edupulse.edu` (Hasitha Allam — `LOW` risk)
- **Other seeded students:** `arjun.reddy@edupulse.edu` (`MEDIUM` risk), `priya.verma@edupulse.edu` (`HIGH` risk), `karthik.sai@edupulse.edu`, `sneha.patel@edupulse.edu`

---

## Testing
- **Backend Unit Tests:** `mvn -f backend\pom.xml test`
- **Frontend Build & Vitest:** `cd frontend && npm run build && npm test`
- **Postman Collection:** Import [EduPulse.postman_collection.json](postman/EduPulse.postman_collection.json)

---

## Documentation
- [Architecture & Mermaid Diagrams](docs/architecture.md)
- [Database ER Diagram & Schema](docs/database-er.md)
- [API Reference](docs/api-reference.md)
- [Kafka Event Flow](docs/kafka-event-flow.md)
- [Test Report](docs/test-report.md)
- [Wipro 100-Mark Evaluation Mapping](docs/evaluation-mapping.md)
- [Demo Script & Viva Q&A Guide](docs/viva-guide.md)

---

## Known Limitations & Future Enhancements
- Academic risk scoring currently uses a transparent deterministic rule-based engine (`RULE_BASED_V1`); the `AcademicRiskEvaluator` interface is modular so a trained ML model microservice can be plugged in later.
- Password reset exposes the generated token in local dev mode (`EXPOSE_RESET_TOKEN=true`) to work without an SMTP server; disable this flag and wire Spring Mail in production.
- Service routing uses env-configurable direct URLs instead of Eureka Server to conserve ~350 MB RAM on 8 GB developer laptops.

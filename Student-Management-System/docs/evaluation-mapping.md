# Wipro TalentNext 100-Mark Evaluation Mapping

| Criterion | Marks | Evidence in EduPulse |
|---|---:|---|
| 1. Problem Understanding & Requirements | 10 | Full student/faculty/admin workflows, business rules, normalized ER schema ([database-er.md](database-er.md)), non-functional 8 GB RAM optimization |
| 2. Frontend Development | 15 | React + TypeScript + Vite + Tailwind CSS responsive UI, 3 role portals, Recharts analytics, search/filter/pagination, form validation, loading/empty/error states, confirm dialogs, password toggle |
| 3. Spring Boot Microservices | 20 | 7 independent services + API Gateway + shared `edupulse-common` multi-module Maven project, Spring Boot 4.0.11 + Spring Cloud 2025.1.6, clean domain separation |
| 4. AuthService & JWT Security | 10 | BCrypt hashing, HS256 JWT generation & Gateway validation, spoof-header stripping, `@PreAuthorize` RBAC, student isolation, forgot/reset/change password, env-based secrets |
| 5. Database Integration & REST APIs | 15 | MySQL 8.0, 7 logical schemas, FKs & unique constraints (`V1__init_edupulse_schemas.sql`), JPA repositories, pagination, automated demo seeding, Postman collection |
| 6. Kafka Implementation | 10 | Apache Kafka 4.4.0 (KRaft), 7 event topics, graceful producer degradation, `NotificationKafkaConsumer`, live Notification Centre with unread badge |
| 7. Testing & Exception Handling | 10 | JUnit 5 + Mockito backend tests, Vitest + React Testing Library frontend tests, standardized `ErrorResponse` via `@RestControllerAdvice`, full input validation |
| 8. Project Demonstration & Viva | 10 | End-to-end demo data (`LOW`/`MEDIUM`/`HIGH` risk students), complete README, Mermaid diagrams, [viva-guide.md](viva-guide.md), clean branch `edupulse-capstone` on GitHub |

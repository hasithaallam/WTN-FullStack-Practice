# EduPulse – Demo Script & Viva Q&A Guide

## 5-Minute Live Demonstration Script
1. **Landing & Login:** Open `http://localhost:5173`, show platform architecture highlights, then sign in as **Admin** (`admin@edupulse.edu`).
2. **Admin Analytics:** Highlight live KPIs (students, faculty, attendance %, pass %), Internal vs External bar chart, Risk Distribution pie (`LOW`/`MEDIUM`/`HIGH`), and Attendance vs Marks scatter plot.
3. **Admin CRUD:** Open **Students**, search/filter, create a new student, then open **Enrollments** and enroll them in a course (triggers `edupulse.enrollment.completed` Kafka event).
4. **Faculty Workflow:** Sign in as **Faculty** (`faculty@edupulse.edu`), open **Attendance** to mark bulk attendance, open **Marks & Results** to save marks and click **Publish Results** (triggers `marks.published` & `result.announced` Kafka events).
5. **Risk & Interventions:** Open **Risk & Interventions**, show Priya Verma (`CS2024003`) flagged **HIGH RISK** with transparent reasons (attendance <60%, failed 2 courses), and create/update an intervention record.
6. **Student Isolation & Notification Centre:** Sign in as **Student** (`student@edupulse.edu`), view personal profile, attendance, scorecard/SGPA, rule-based risk explanation, and live Kafka notifications. Mention Help Centre FAQs & support ticket tracking.

## Key Viva Questions & Answers
- **Q: Why 7 logical MySQL schemas on one server instead of 7 database servers?**
  A: Preserves microservice data-ownership boundaries while keeping memory practical on an 8 GB RAM development laptop. Each service can later be pointed at its own dedicated MySQL instance by changing `spring.datasource.url`.
- **Q: Why direct env-configurable Gateway routing instead of Eureka?**
  A: Eliminates an extra ~350 MB JVM process during local development/demo while remaining container/cloud-friendly via environment variables (`AUTH_SERVICE_URL`, etc.).
- **Q: Is the risk prediction engine AI/ML?**
  A: No — it is intentionally a transparent, deterministic weighted rule-based engine (`RULE_BASED_V1`). It sits behind the `AcademicRiskEvaluator` interface so a trained ML model service can replace it cleanly later.
- **Q: How do you prevent students from seeing another student's data?**
  A: Backend controllers check the verified `EduPulsePrincipal` from the JWT/Gateway headers (`profileId`, `userId`, `email`). Frontend route guards are purely UX; security is enforced server-side.
- **Q: Why KRaft mode for Apache Kafka?**
  A: Kafka 4.x runs without ZooKeeper using KRaft consensus, reducing memory usage and simplifying Windows startup.
- **Q: What happens if Kafka is temporarily down?**
  A: Producers catch broker errors with a short `max.block.ms=2000`, log a warning, and keep core academic REST APIs operational.

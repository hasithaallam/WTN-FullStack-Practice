# EduPulse System Architecture

```mermaid
flowchart TB
    UI["React 18 + TypeScript + Vite (:5173)\nTailwind CSS · Recharts · Axios"] --> GW["Spring Cloud API Gateway (:18080)\nJWT Validation · Spoof Header Stripping · CORS"]

    GW --> AUTH["auth-service (:18081)"]
    GW --> STU["student-service (:8082)"]
    GW --> FAC["faculty-service (:8083)"]
    GW --> CRS["course-service (:8084)"]
    GW --> ATT["attendance-service (:8085)"]
    GW --> RES["result-service (:8086)"]
    GW --> NOTIF["notification-service (:8087)"]

    AUTH --> DB[("MySQL 8.0\n7 Logical Schemas")]
    STU --> DB
    FAC --> DB
    CRS --> DB
    ATT --> DB
    RES --> DB
    NOTIF --> DB

    AUTH -. "edupulse.student.registered" .-> K[["Apache Kafka 4.4.0\nKRaft Mode (:9092)"]]
    CRS -. "edupulse.enrollment.completed" .-> K
    ATT -. "edupulse.attendance.low" .-> K
    RES -. "edupulse.marks.published\nedupulse.result.announced\nedupulse.intervention.created" .-> K
    NOTIF -. "edupulse.announcement.published" .-> K
    K --> NOTIF
```

## Security Flow
1. Clients authenticate at `POST /api/auth/login` or `POST /api/auth/register`.
2. `auth-service` hashes passwords with **BCrypt** and issues an **HS256 JWT** containing `uid`, `sub` (email), `name`, `role`, and `pid` (profileId).
3. `api-gateway` strips any incoming `X-User-*` headers, verifies the JWT signature & expiry, and propagates verified identity headers downstream.
4. Downstream services enforce both **Spring Security `@PreAuthorize`** role checks and **record ownership validation** (students can only read/update their own records).
5. Even if called directly during local single-service testing, downstream services validate the `Authorization: Bearer <token>` header using the shared `${JWT_SECRET}` environment variable.

## Academic Risk Prediction Engine (`RULE_BASED_V1`)
Implemented behind the modular `AcademicRiskEvaluator` interface in `result-service`:
- Attendance rules (up to 40 pts): `<60%` (+40), `<75%` (+25), `<82%` (+8)
- Average marks rules (up to 40 pts): `<45%` (+40), `<60%` (+22), `<70%` (+8)
- Failed courses (up to 30 pts): `>=2` (+30), `1` (+18)
- Internal vs external drop (up to 10 pts): gap `>=20%` (+10)
- Classification: `>=55` → **HIGH**, `>=25` → **MEDIUM**, `<25` → **LOW**

This is explicitly a transparent, explainable **deterministic rule-based engine** — not a trained machine-learning model.

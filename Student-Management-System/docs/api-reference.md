# EduPulse API Reference (via API Gateway `http://localhost:18080`)

| Service | Method | Endpoint | Roles | Purpose |
|---|---|---|---|---|
| Auth | POST | `/api/auth/register` | Public | Register student account (emits Kafka event) |
| Auth | POST | `/api/auth/login` | Public | Authenticate and receive HS256 JWT |
| Auth | GET | `/api/auth/me` | Any | Current user profile |
| Auth | POST | `/api/auth/change-password` | Any | Update password |
| Auth | POST | `/api/auth/forgot-password` | Public | Generate 30-min reset token |
| Auth | POST | `/api/auth/reset-password` | Public | Reset password with token |
| Auth | GET/POST | `/api/auth/users` | ADMIN | List / create user accounts |
| Auth | PATCH | `/api/auth/users/{id}/status` | ADMIN | Activate / deactivate user |
| Student | GET | `/api/students` | ADMIN, FACULTY | Paginated search & filter |
| Student | GET | `/api/students/summary` | ADMIN, FACULTY | Total, active & dept breakdown |
| Student | GET/PUT | `/api/students/me` | STUDENT | Self profile view & permitted edit |
| Student | GET | `/api/students/{id}` | Any (isolated) | Get student (students own only) |
| Student | POST/PUT/DELETE | `/api/students[/{id}]` | ADMIN | Student CRUD |
| Faculty | GET | `/api/faculty`, `/api/faculty/summary` | Any / ADMIN,FACULTY | Faculty list & count |
| Faculty | GET/PUT | `/api/faculty/me` | FACULTY | Self faculty profile |
| Faculty | GET | `/api/faculty/my-assignments` | FACULTY | Assigned courses |
| Faculty | POST/DELETE | `/api/faculty/assignments[/{id}]` | ADMIN | Assign / remove course |
| Course | GET/POST/PUT/DELETE | `/api/departments[/{id}]` | Read: Any / Write: ADMIN | Department management |
| Course | GET/POST | `/api/semesters` | Read: Any / Write: ADMIN | Semester management |
| Course | GET/POST/PUT/DELETE | `/api/courses[/{id}]` | Read: Any / Write: ADMIN | Course management |
| Course | GET | `/api/courses/summary` | ADMIN, FACULTY | Totals & enrollments by course |
| Course | GET/POST | `/api/enrollments` | Any (isolated) | View / enroll (duplicate check + Kafka event) |
| Attendance | POST | `/api/attendance/mark` | ADMIN, FACULTY | Bulk daily mark (`PRESENT`/`ABSENT`/`LATE`) |
| Attendance | GET | `/api/attendance/summary` | ADMIN, FACULTY | Institutional & student summaries |
| Attendance | GET | `/api/attendance/course/{id}/report` | ADMIN, FACULTY | Course attendance report |
| Attendance | GET | `/api/attendance/me` | STUDENT | Student's own attendance |
| Result | GET/POST | `/api/exams` | Read: Any / Write: ADMIN,FACULTY | Manage examinations |
| Result | POST | `/api/exams/{id}/publish` | ADMIN, FACULTY | Publish exam results + Kafka alerts |
| Result | GET/POST | `/api/marks` | ADMIN, FACULTY | Marks list & entry (validated limits) |
| Result | GET | `/api/marks/me`, `/api/results/me` | STUDENT | Published student marks & SGPA |
| Result | GET | `/api/analytics/overview` | ADMIN, FACULTY | Pass %, course perf, grades, risk, scatter |
| Result | GET | `/api/analytics/risk`, `/api/analytics/risk/me` | ADMIN,FACULTY / STUDENT | Rule-based risk assessments |
| Result | GET/POST/PATCH | `/api/interventions[/{id}]` | ADMIN, FACULTY | Intervention workflow + Kafka alert |
| Notification | GET | `/api/notifications`, `/api/notifications/unread-count` | Any | Notification Centre & badge |
| Notification | PATCH/POST | `/api/notifications/{id}/read`, `/mark-all-read` | Any | Mark read |
| Notification | GET/POST | `/api/announcements` | Read: Any / Write: ADMIN,FACULTY | Broadcast announcements via Kafka |
| Help Centre | GET | `/api/faqs` | Public | Frequently asked questions |
| Help Centre | GET/POST/PATCH | `/api/tickets[/{id}]` | Any / PATCH: ADMIN | Support tickets |

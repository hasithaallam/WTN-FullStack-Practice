# EduPulse Database ER Diagram

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigns
    USERS ||--o{ PASSWORD_RESET_TOKENS : requests
    DEPARTMENTS ||--o{ COURSES : offers
    SEMESTERS ||--o{ COURSES : schedules
    COURSES ||--o{ ENROLLMENTS : receives
    SEMESTERS ||--o{ ENROLLMENTS : groups
    FACULTY ||--o{ FACULTY_COURSE_ASSIGNMENTS : teaches
    EXAMINATIONS ||--o{ MARKS_ENTRIES : records

    ROLES {
        bigint id PK
        varchar name UK
    }
    USERS {
        bigint id PK
        varchar full_name
        varchar email UK
        varchar password_hash
        bigint role_id FK
        bigint profile_id
        boolean active
    }
    STUDENTS {
        bigint id PK
        bigint user_id UK
        varchar roll_number UK
        varchar email UK
        bigint department_id
        int current_semester
        varchar status
    }
    FACULTY {
        bigint id PK
        bigint user_id UK
        varchar employee_code UK
        varchar email UK
        bigint department_id
        varchar designation
    }
    DEPARTMENTS {
        bigint id PK
        varchar code UK
        varchar name UK
    }
    SEMESTERS {
        bigint id PK
        varchar name UK
        int semester_number
        varchar academic_year
    }
    COURSES {
        bigint id PK
        varchar code UK
        varchar title
        bigint department_id FK
        bigint semester_id FK
        decimal internal_max_marks
        decimal external_max_marks
    }
    ENROLLMENTS {
        bigint id PK
        bigint student_id
        bigint course_id FK
        bigint semester_id FK
        varchar status
    }
    ATTENDANCE_RECORDS {
        bigint id PK
        bigint student_id
        bigint course_id
        date attendance_date
        varchar status
    }
    EXAMINATIONS {
        bigint id PK
        bigint course_id
        bigint semester_id
        varchar exam_type
        boolean published
    }
    MARKS_ENTRIES {
        bigint id PK
        bigint examination_id FK
        bigint student_id
        decimal internal_marks
        decimal external_marks
        decimal total_marks
        varchar grade
        varchar pass_status
    }
    SEMESTER_RESULTS {
        bigint id PK
        bigint student_id
        bigint semester_id
        decimal sgpa
        decimal overall_percentage
        varchar result_status
    }
    ACADEMIC_INTERVENTIONS {
        bigint id PK
        bigint student_id
        bigint faculty_id
        varchar risk_level
        varchar status
    }
    NOTIFICATIONS {
        bigint id PK
        bigint recipient_user_id
        varchar recipient_role
        varchar category
        boolean is_read
        varchar source_event_topic
    }
    ANNOUNCEMENTS {
        bigint id PK
        varchar title
        varchar audience_role
        varchar priority
    }
    FAQS {
        bigint id PK
        varchar category
        varchar question
    }
    SUPPORT_TICKETS {
        bigint id PK
        bigint user_id
        varchar category
        varchar status
    }
```

Logical schema isolation:
- `edupulse_auth`: `roles`, `users`, `password_reset_tokens`
- `edupulse_student`: `students`
- `edupulse_faculty`: `faculty`, `faculty_course_assignments`
- `edupulse_course`: `departments`, `semesters`, `courses`, `enrollments`
- `edupulse_attendance`: `attendance_records`
- `edupulse_result`: `examinations`, `marks_entries`, `semester_results`, `academic_interventions`
- `edupulse_notification`: `notifications`, `announcements`, `faqs`, `support_tickets`

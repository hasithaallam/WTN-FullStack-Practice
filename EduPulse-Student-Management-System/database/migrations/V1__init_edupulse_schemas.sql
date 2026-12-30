-- =====================================================================
-- EduPulse – Intelligent Student Success & Academic Management Platform
-- V1: Logical MySQL 8.0 schemas per microservice + normalized tables
-- Non-destructive: uses CREATE DATABASE/TABLE IF NOT EXISTS
-- =====================================================================

CREATE DATABASE IF NOT EXISTS edupulse_auth CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS edupulse_student CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS edupulse_faculty CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS edupulse_course CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS edupulse_attendance CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS edupulse_result CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE DATABASE IF NOT EXISTS edupulse_notification CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- ------------------------ AUTH SERVICE ------------------------
USE edupulse_auth;

CREATE TABLE IF NOT EXISTS roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(30) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_id BIGINT NOT NULL,
    profile_id BIGINT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ------------------------ STUDENT SERVICE ------------------------
USE edupulse_student;

CREATE TABLE IF NOT EXISTS students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL UNIQUE,
    roll_number VARCHAR(40) NOT NULL UNIQUE,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(25) NULL,
    date_of_birth DATE NULL,
    gender VARCHAR(20) NULL,
    address VARCHAR(300) NULL,
    department_id BIGINT NULL,
    department_name VARCHAR(120) NULL,
    program VARCHAR(100) NOT NULL DEFAULT 'B.Tech',
    current_semester INT NOT NULL DEFAULT 1,
    batch_year INT NOT NULL DEFAULT 2024,
    guardian_name VARCHAR(120) NULL,
    guardian_phone VARCHAR(25) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_students_dept (department_id),
    INDEX idx_students_status (status),
    INDEX idx_students_sem (current_semester)
);

-- ------------------------ FACULTY SERVICE ------------------------
USE edupulse_faculty;

CREATE TABLE IF NOT EXISTS faculty (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL UNIQUE,
    employee_code VARCHAR(40) NOT NULL UNIQUE,
    first_name VARCHAR(80) NOT NULL,
    last_name VARCHAR(80) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(25) NULL,
    designation VARCHAR(80) NOT NULL DEFAULT 'Assistant Professor',
    qualification VARCHAR(120) NULL,
    specialization VARCHAR(160) NULL,
    department_id BIGINT NULL,
    department_name VARCHAR(120) NULL,
    office_room VARCHAR(40) NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_faculty_dept (department_id)
);

CREATE TABLE IF NOT EXISTS faculty_course_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    faculty_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    course_code VARCHAR(30) NOT NULL,
    course_title VARCHAR(160) NOT NULL,
    semester_id BIGINT NULL,
    section VARCHAR(20) NOT NULL DEFAULT 'A',
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_faculty_course_section (faculty_id, course_id, section),
    CONSTRAINT fk_fca_faculty FOREIGN KEY (faculty_id) REFERENCES faculty(id) ON DELETE CASCADE
);

-- ------------------------ COURSE SERVICE ------------------------
USE edupulse_course;

CREATE TABLE IF NOT EXISTS departments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL UNIQUE,
    description VARCHAR(400) NULL,
    head_of_department VARCHAR(120) NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS semesters (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(60) NOT NULL UNIQUE,
    semester_number INT NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS courses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(500) NULL,
    credits INT NOT NULL DEFAULT 3,
    department_id BIGINT NOT NULL,
    semester_id BIGINT NOT NULL,
    faculty_id BIGINT NULL,
    faculty_name VARCHAR(160) NULL,
    max_capacity INT NOT NULL DEFAULT 60,
    internal_max_marks DECIMAL(6,2) NOT NULL DEFAULT 40.00,
    external_max_marks DECIMAL(6,2) NOT NULL DEFAULT 60.00,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_courses_dept FOREIGN KEY (department_id) REFERENCES departments(id),
    CONSTRAINT fk_courses_sem FOREIGN KEY (semester_id) REFERENCES semesters(id)
);

CREATE TABLE IF NOT EXISTS enrollments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    student_roll_number VARCHAR(40) NULL,
    student_name VARCHAR(160) NULL,
    course_id BIGINT NOT NULL,
    semester_id BIGINT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ENROLLED',
    enrolled_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_student_course_sem (student_id, course_id, semester_id),
    CONSTRAINT fk_enroll_course FOREIGN KEY (course_id) REFERENCES courses(id),
    CONSTRAINT fk_enroll_sem FOREIGN KEY (semester_id) REFERENCES semesters(id)
);

-- ------------------------ ATTENDANCE SERVICE ------------------------
USE edupulse_attendance;

CREATE TABLE IF NOT EXISTS attendance_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    student_roll_number VARCHAR(40) NULL,
    student_name VARCHAR(160) NULL,
    course_id BIGINT NOT NULL,
    course_code VARCHAR(30) NULL,
    course_title VARCHAR(160) NULL,
    faculty_id BIGINT NULL,
    attendance_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL,
    remarks VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_att_student_course_date (student_id, course_id, attendance_date),
    INDEX idx_att_student (student_id),
    INDEX idx_att_course_date (course_id, attendance_date)
);

-- ------------------------ RESULT SERVICE ------------------------
USE edupulse_result;

CREATE TABLE IF NOT EXISTS examinations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    exam_type VARCHAR(30) NOT NULL,
    course_id BIGINT NOT NULL,
    course_code VARCHAR(30) NULL,
    course_title VARCHAR(160) NULL,
    semester_id BIGINT NOT NULL,
    semester_name VARCHAR(60) NULL,
    exam_date DATE NULL,
    internal_max_marks DECIMAL(6,2) NOT NULL DEFAULT 40.00,
    external_max_marks DECIMAL(6,2) NOT NULL DEFAULT 60.00,
    pass_percentage DECIMAL(5,2) NOT NULL DEFAULT 40.00,
    published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_exam_course_sem_type (course_id, semester_id, exam_type)
);

CREATE TABLE IF NOT EXISTS marks_entries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    examination_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    student_roll_number VARCHAR(40) NULL,
    student_name VARCHAR(160) NULL,
    course_id BIGINT NOT NULL,
    course_code VARCHAR(30) NULL,
    course_title VARCHAR(160) NULL,
    department_id BIGINT NULL,
    department_name VARCHAR(120) NULL,
    semester_id BIGINT NOT NULL,
    internal_marks DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    external_marks DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    internal_max DECIMAL(6,2) NOT NULL DEFAULT 40.00,
    external_max DECIMAL(6,2) NOT NULL DEFAULT 60.00,
    total_marks DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    max_total_marks DECIMAL(6,2) NOT NULL DEFAULT 100.00,
    percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    grade VARCHAR(5) NOT NULL DEFAULT 'F',
    grade_point DECIMAL(3,1) NOT NULL DEFAULT 0.0,
    pass_status VARCHAR(15) NOT NULL DEFAULT 'FAIL',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    entered_by_faculty_id BIGINT NULL,
    remarks VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_marks_exam_student (examination_id, student_id),
    CONSTRAINT fk_marks_exam FOREIGN KEY (examination_id) REFERENCES examinations(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS semester_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    student_roll_number VARCHAR(40) NULL,
    student_name VARCHAR(160) NULL,
    semester_id BIGINT NOT NULL,
    semester_name VARCHAR(60) NULL,
    total_courses INT NOT NULL DEFAULT 0,
    passed_courses INT NOT NULL DEFAULT 0,
    failed_courses INT NOT NULL DEFAULT 0,
    sgpa DECIMAL(4,2) NOT NULL DEFAULT 0.00,
    overall_percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    result_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMP NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_result_student_sem (student_id, semester_id)
);

CREATE TABLE IF NOT EXISTS academic_interventions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT NOT NULL,
    student_roll_number VARCHAR(40) NULL,
    student_name VARCHAR(160) NULL,
    course_id BIGINT NULL,
    course_title VARCHAR(160) NULL,
    faculty_id BIGINT NOT NULL,
    faculty_name VARCHAR(160) NULL,
    risk_level VARCHAR(20) NOT NULL,
    reason_summary VARCHAR(500) NOT NULL,
    action_plan VARCHAR(1000) NOT NULL,
    follow_up_notes VARCHAR(1000) NULL,
    baseline_attendance DECIMAL(5,2) NULL,
    baseline_percentage DECIMAL(5,2) NULL,
    current_attendance DECIMAL(5,2) NULL,
    current_percentage DECIMAL(5,2) NULL,
    status VARCHAR(25) NOT NULL DEFAULT 'OPEN',
    target_date DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_interv_student (student_id),
    INDEX idx_interv_faculty (faculty_id),
    INDEX idx_interv_status (status)
);

-- ------------------------ NOTIFICATION SERVICE ------------------------
USE edupulse_notification;

CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_user_id BIGINT NULL,
    recipient_role VARCHAR(30) NULL,
    title VARCHAR(180) NOT NULL,
    message VARCHAR(1000) NOT NULL,
    category VARCHAR(50) NOT NULL,
    target_route VARCHAR(200) NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    source_event_topic VARCHAR(120) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_user_read (recipient_user_id, is_read),
    INDEX idx_notif_role (recipient_role)
);

CREATE TABLE IF NOT EXISTS announcements (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    content VARCHAR(2000) NOT NULL,
    audience_role VARCHAR(30) NOT NULL DEFAULT 'ALL',
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    created_by_user_id BIGINT NULL,
    created_by_name VARCHAR(120) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS faqs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    category VARCHAR(60) NOT NULL,
    question VARCHAR(300) NOT NULL,
    answer VARCHAR(1500) NOT NULL,
    display_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS support_tickets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    user_name VARCHAR(120) NULL,
    user_role VARCHAR(30) NULL,
    category VARCHAR(60) NOT NULL,
    subject VARCHAR(180) NOT NULL,
    description VARCHAR(2000) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN',
    resolution_notes VARCHAR(1500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tickets_user (user_id),
    INDEX idx_tickets_status (status)
);

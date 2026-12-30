package com.edupulse.course.config;

import com.edupulse.course.model.*;
import com.edupulse.course.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

@Component
public class CourseDataSeeder implements CommandLineRunner {
    private final DepartmentRepository deptRepo;
    private final SemesterRepository semRepo;
    private final CourseRepository courseRepo;
    private final EnrollmentRepository enrollRepo;
    private final boolean seedEnabled;

    public CourseDataSeeder(DepartmentRepository deptRepo, SemesterRepository semRepo,
                            CourseRepository courseRepo, EnrollmentRepository enrollRepo,
                            @Value("${edupulse.seed.enabled:true}") boolean seedEnabled) {
        this.deptRepo = deptRepo;
        this.semRepo = semRepo;
        this.courseRepo = courseRepo;
        this.enrollRepo = enrollRepo;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled || deptRepo.count() > 0) return;

        Department cse = dept("CSE", "Computer Science & Engineering", "Software engineering, cloud, microservices and web systems", "Dr. Rajesh Sharma");
        Department ece = dept("ECE", "Electronics & Communication", "Embedded systems, VLSI and signal processing", "Dr. Srinivas Rao");
        Department aids = dept("AIDS", "Artificial Intelligence & Data Science", "Machine learning, analytics and intelligent systems", "Dr. Meera Nair");

        Semester sem5 = sem("Semester 5 (2026-27)", 5, "2026-27", LocalDate.of(2026, 7, 15), LocalDate.of(2026, 12, 20), true);
        Semester sem6 = sem("Semester 6 (2027)", 6, "2026-27", LocalDate.of(2027, 1, 10), LocalDate.of(2027, 5, 30), false);

        Course c1 = course("CS501", "Full Stack Web Development", "React, TypeScript, REST APIs and modern UI engineering", 4, cse, sem5, 1L, "Prof. Rajesh Sharma");
        Course c2 = course("CS502", "Microservices Architecture", "Spring Boot, Spring Cloud Gateway, Kafka and distributed patterns", 4, cse, sem5, 1L, "Prof. Rajesh Sharma");
        Course c3 = course("CS503", "Database Management Systems", "Relational modeling, SQL optimization, transactions and indexing", 3, cse, sem5, 2L, "Prof. Meera Nair");
        Course c4 = course("AI501", "Applied Machine Learning", "Supervised learning, evaluation metrics and model pipelines", 4, aids, sem5, 2L, "Prof. Meera Nair");
        course("EC501", "Embedded Systems Design", "Microcontrollers, RTOS and hardware interfacing", 3, ece, sem5, null, null);
        course("CS601", "Cloud Native DevOps", "Containers, CI/CD pipelines and observability", 4, cse, sem6, 1L, "Prof. Rajesh Sharma");

        // Enroll 5 seeded students
        enroll(1L, "CS2024001", "Hasitha Allam", c1, sem5);
        enroll(1L, "CS2024001", "Hasitha Allam", c2, sem5);
        enroll(1L, "CS2024001", "Hasitha Allam", c3, sem5);
        enroll(2L, "CS2024002", "Arjun Reddy", c1, sem5);
        enroll(2L, "CS2024002", "Arjun Reddy", c2, sem5);
        enroll(2L, "CS2024002", "Arjun Reddy", c3, sem5);
        enroll(3L, "CS2024003", "Priya Verma", c1, sem5);
        enroll(3L, "CS2024003", "Priya Verma", c2, sem5);
        enroll(4L, "EC2024004", "Karthik Sai", c1, sem5);
        enroll(4L, "EC2024004", "Karthik Sai", c3, sem5);
        enroll(5L, "AI2024005", "Sneha Patel", c4, sem5);
        enroll(5L, "AI2024005", "Sneha Patel", c3, sem5);
    }

    private Department dept(String code, String name, String desc, String hod) {
        Department d = new Department();
        d.setCode(code); d.setName(name); d.setDescription(desc); d.setHeadOfDepartment(hod); d.setActive(true);
        return deptRepo.save(d);
    }
    private Semester sem(String name, int num, String yr, LocalDate s, LocalDate e, boolean active) {
        Semester sm = new Semester();
        sm.setName(name); sm.setSemesterNumber(num); sm.setAcademicYear(yr); sm.setStartDate(s); sm.setEndDate(e); sm.setActive(active);
        return semRepo.save(sm);
    }
    private Course course(String code, String title, String desc, int cr, Department d, Semester s, Long fid, String fname) {
        Course c = new Course();
        c.setCode(code); c.setTitle(title); c.setDescription(desc); c.setCredits(cr);
        c.setDepartment(d); c.setSemester(s); c.setFacultyId(fid); c.setFacultyName(fname);
        c.setMaxCapacity(60); c.setInternalMaxMarks(new BigDecimal("40.00")); c.setExternalMaxMarks(new BigDecimal("60.00"));
        return courseRepo.save(c);
    }
    private void enroll(Long sid, String roll, String name, Course c, Semester s) {
        Enrollment e = new Enrollment();
        e.setStudentId(sid); e.setStudentRollNumber(roll); e.setStudentName(name); e.setCourse(c); e.setSemester(s); e.setStatus("ENROLLED");
        enrollRepo.save(e);
    }
}

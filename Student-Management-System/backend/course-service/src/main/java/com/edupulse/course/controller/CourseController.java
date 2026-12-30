package com.edupulse.course.controller;

import com.edupulse.common.dto.ErrorResponse;
import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.common.util.JsonUtil;
import com.edupulse.course.model.*;
import com.edupulse.course.repository.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CourseController {

    private static final Logger log = LoggerFactory.getLogger(CourseController.class);

    private final DepartmentRepository deptRepo;
    private final SemesterRepository semRepo;
    private final CourseRepository courseRepo;
    private final EnrollmentRepository enrollRepo;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final boolean kafkaEnabled;

    public CourseController(DepartmentRepository deptRepo, SemesterRepository semRepo,
                            CourseRepository courseRepo, EnrollmentRepository enrollRepo,
                            KafkaTemplate<String, String> kafkaTemplate,
                            @Value("${edupulse.kafka.enabled:true}") boolean kafkaEnabled) {
        this.deptRepo = deptRepo;
        this.semRepo = semRepo;
        this.courseRepo = courseRepo;
        this.enrollRepo = enrollRepo;
        this.kafkaTemplate = kafkaTemplate;
        this.kafkaEnabled = kafkaEnabled;
    }

    public record DeptReq(@NotBlank String code, @NotBlank String name, String description, String headOfDepartment, Boolean active) {}
    public record SemReq(@NotBlank String name, @NotNull Integer semesterNumber, @NotBlank String academicYear,
                         @NotNull LocalDate startDate, @NotNull LocalDate endDate, Boolean active) {}
    public record CourseReq(@NotBlank String code, @NotBlank String title, String description, @Min(1) Integer credits,
                            @NotNull Long departmentId, @NotNull Long semesterId, Long facultyId, String facultyName,
                            Integer maxCapacity, BigDecimal internalMaxMarks, BigDecimal externalMaxMarks, Boolean active) {}
    public record EnrollReq(@NotNull Long studentId, String studentRollNumber, String studentName,
                            @NotNull Long courseId, Long semesterId) {}

    // ---- Departments ----
    @GetMapping("/departments")
    public List<Department> listDepartments() { return deptRepo.findAll(); }

    @PostMapping("/departments")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Department> createDept(@Valid @RequestBody DeptReq req) {
        if (deptRepo.existsByCodeIgnoreCase(req.code()) || deptRepo.existsByNameIgnoreCase(req.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Department code or name already exists");
        }
        Department d = new Department();
        d.setCode(req.code().trim().toUpperCase());
        d.setName(req.name().trim());
        d.setDescription(req.description());
        d.setHeadOfDepartment(req.headOfDepartment());
        d.setActive(req.active() == null || req.active());
        return ResponseEntity.status(HttpStatus.CREATED).body(deptRepo.save(d));
    }

    @PutMapping("/departments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Department updateDept(@PathVariable Long id, @RequestBody DeptReq req) {
        Department d = deptRepo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));
        if (req.name() != null && !req.name().isBlank()) d.setName(req.name().trim());
        if (req.description() != null) d.setDescription(req.description());
        if (req.headOfDepartment() != null) d.setHeadOfDepartment(req.headOfDepartment());
        if (req.active() != null) d.setActive(req.active());
        return deptRepo.save(d);
    }

    @DeleteMapping("/departments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteDept(@PathVariable Long id) {
        deptRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ---- Semesters ----
    @GetMapping("/semesters")
    public List<Semester> listSemesters() { return semRepo.findAll(); }

    @PostMapping("/semesters")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Semester> createSem(@Valid @RequestBody SemReq req) {
        if (semRepo.existsByNameIgnoreCase(req.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Semester already exists");
        }
        Semester s = new Semester();
        s.setName(req.name().trim());
        s.setSemesterNumber(req.semesterNumber());
        s.setAcademicYear(req.academicYear().trim());
        s.setStartDate(req.startDate());
        s.setEndDate(req.endDate());
        s.setActive(Boolean.TRUE.equals(req.active()));
        return ResponseEntity.status(HttpStatus.CREATED).body(semRepo.save(s));
    }

    // ---- Courses ----
    @GetMapping("/courses")
    public List<Course> listCourses(@RequestParam(required = false) Long departmentId,
                                    @RequestParam(required = false) Long semesterId,
                                    @RequestParam(required = false) Long facultyId) {
        if (facultyId != null) return courseRepo.findByFacultyId(facultyId);
        if (departmentId != null) return courseRepo.findByDepartment_Id(departmentId);
        if (semesterId != null) return courseRepo.findBySemester_Id(semesterId);
        return courseRepo.findAll();
    }

    @GetMapping("/courses/{id}")
    public Course getCourse(@PathVariable Long id) {
        return courseRepo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }

    @GetMapping("/courses/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public Map<String, Object> courseSummary() {
        Map<String, Long> byCourse = new LinkedHashMap<>();
        for (Object[] row : enrollRepo.countByCourse()) {
            byCourse.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
        }
        return Map.of(
                "totalDepartments", deptRepo.count(),
                "totalCourses", courseRepo.count(),
                "totalEnrollments", enrollRepo.count(),
                "enrollmentsByCourse", byCourse
        );
    }

    @PostMapping("/courses")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Course> createCourse(@Valid @RequestBody CourseReq req) {
        if (courseRepo.existsByCodeIgnoreCase(req.code())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Course code already exists");
        }
        Department dept = deptRepo.findById(req.departmentId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Department not found"));
        Semester sem = semRepo.findById(req.semesterId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Semester not found"));

        Course c = new Course();
        c.setCode(req.code().trim().toUpperCase());
        c.setTitle(req.title().trim());
        c.setDescription(req.description());
        c.setCredits(req.credits() != null ? req.credits() : 3);
        c.setDepartment(dept);
        c.setSemester(sem);
        c.setFacultyId(req.facultyId());
        c.setFacultyName(req.facultyName());
        c.setMaxCapacity(req.maxCapacity() != null ? req.maxCapacity() : 60);
        if (req.internalMaxMarks() != null) c.setInternalMaxMarks(req.internalMaxMarks());
        if (req.externalMaxMarks() != null) c.setExternalMaxMarks(req.externalMaxMarks());
        c.setActive(req.active() == null || req.active());
        return ResponseEntity.status(HttpStatus.CREATED).body(courseRepo.save(c));
    }

    @PutMapping("/courses/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Course updateCourse(@PathVariable Long id, @RequestBody CourseReq req) {
        Course c = courseRepo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
        if (req.title() != null && !req.title().isBlank()) c.setTitle(req.title().trim());
        if (req.description() != null) c.setDescription(req.description());
        if (req.credits() != null) c.setCredits(req.credits());
        if (req.facultyId() != null) c.setFacultyId(req.facultyId());
        if (req.facultyName() != null) c.setFacultyName(req.facultyName());
        if (req.maxCapacity() != null) c.setMaxCapacity(req.maxCapacity());
        if (req.internalMaxMarks() != null) c.setInternalMaxMarks(req.internalMaxMarks());
        if (req.externalMaxMarks() != null) c.setExternalMaxMarks(req.externalMaxMarks());
        if (req.active() != null) c.setActive(req.active());
        return courseRepo.save(c);
    }

    @DeleteMapping("/courses/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteCourse(@PathVariable Long id) {
        courseRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ---- Enrollments ----
    @GetMapping("/enrollments")
    public List<Enrollment> listEnrollments(@RequestParam(required = false) Long studentId,
                                            @RequestParam(required = false) Long courseId,
                                            @AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.isStudent()) {
            if (principal.profileId() == null) {
                throw new AccessDeniedException("Student profile is not linked to this account yet. Sign in again once StudentService is online or contact Admin.");
            }
            Long sid = studentId != null ? studentId : principal.profileId();
            if (!principal.profileId().equals(sid)) {
                throw new AccessDeniedException("Students can only view their own enrollments");
            }
            return enrollRepo.findByStudentId(sid);
        }
        if (studentId != null) return enrollRepo.findByStudentId(studentId);
        if (courseId != null) return enrollRepo.findByCourse_Id(courseId);
        return enrollRepo.findAll();
    }

    @PostMapping("/enrollments")
    public ResponseEntity<Enrollment> enroll(@Valid @RequestBody EnrollReq req,
                                             @AuthenticationPrincipal EduPulsePrincipal principal) {
        Long studentId = req.studentId();
        if (principal.isStudent()) {
            if (principal.profileId() == null) {
                throw new AccessDeniedException("Student profile is not linked to this account yet. Sign in again once StudentService is online or contact Admin.");
            }
            if (!principal.profileId().equals(studentId)) {
                throw new AccessDeniedException("Students can only enroll themselves");
            }
        }
        Course course = courseRepo.findById(req.courseId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
        if (!course.isActive()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course is not open for enrollment");
        }
        Semester sem = req.semesterId() != null
                ? semRepo.findById(req.semesterId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Semester not found"))
                : course.getSemester();

        if (enrollRepo.existsByStudentIdAndCourse_IdAndSemester_Id(studentId, course.getId(), sem.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Student is already enrolled in this course for this semester");
        }
        long current = enrollRepo.countByCourse_IdAndStatus(course.getId(), "ENROLLED");
        if (current >= course.getMaxCapacity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course has reached maximum seat capacity");
        }

        Enrollment e = new Enrollment();
        e.setStudentId(studentId);
        e.setStudentRollNumber(req.studentRollNumber());
        e.setStudentName(req.studentName() != null ? req.studentName() : principal.fullName());
        e.setCourse(course);
        e.setSemester(sem);
        e.setStatus("ENROLLED");
        Enrollment saved = enrollRepo.save(e);

        publishEvent(NotificationEvent.create(
                EventTopics.ENROLLMENT_COMPLETED,
                principal.isStudent() ? principal.userId() : null,
                "STUDENT",
                "Course Enrollment Confirmed",
                "Enrolled in " + course.getCode() + " – " + course.getTitle() + " (" + sem.getName() + ").",
                "ENROLLMENT",
                "/student/courses"
        ));
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/enrollments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> dropEnrollment(@PathVariable Long id) {
        enrollRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void publishEvent(NotificationEvent event) {
        if (!kafkaEnabled) return;
        try {
            kafkaTemplate.send(event.topic(), event.eventId(), JsonUtil.toJson(event));
            log.info("Published Kafka event [{}] to {}", event.eventId(), event.topic());
        } catch (Exception ex) {
            log.warn("Kafka unavailable; skipped event on {}: {}", event.topic(), ex.getMessage());
        }
    }

    @RestControllerAdvice
    static class Advice {
        @ExceptionHandler(ResponseStatusException.class)
        ResponseEntity<ErrorResponse> handle(ResponseStatusException ex, HttpServletRequest req) {
            return ResponseEntity.status(ex.getStatusCode())
                    .body(ErrorResponse.of(ex.getStatusCode().value(), ex.getStatusCode().toString(), ex.getReason(), req.getRequestURI()));
        }
        @ExceptionHandler(AccessDeniedException.class)
        ResponseEntity<ErrorResponse> denied(AccessDeniedException ex, HttpServletRequest req) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ErrorResponse.of(403, "Forbidden", ex.getMessage(), req.getRequestURI()));
        }
    }
}

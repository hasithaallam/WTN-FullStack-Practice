package com.edupulse.attendance.controller;

import com.edupulse.attendance.model.AttendanceRecord;
import com.edupulse.attendance.repository.AttendanceRepository;
import com.edupulse.attendance.service.AttendanceService;
import com.edupulse.attendance.service.AttendanceService.AttendanceStats;
import com.edupulse.attendance.service.AttendanceService.MarkAttendanceRequest;
import com.edupulse.common.dto.ErrorResponse;
import com.edupulse.common.security.EduPulsePrincipal;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
public class AttendanceController {

    private final AttendanceService service;
    private final AttendanceRepository repo;

    public AttendanceController(AttendanceService service, AttendanceRepository repo) {
        this.service = service;
        this.repo = repo;
    }

    @PostMapping("/mark")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<List<AttendanceRecord>> mark(@RequestBody MarkAttendanceRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.markBulk(req));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<AttendanceRecord> list(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        if (courseId != null && date != null) return repo.findByCourseIdAndAttendanceDate(courseId, date);
        if (courseId != null) return repo.findByCourseIdOrderByAttendanceDateDesc(courseId);
        return repo.findAll();
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public Map<String, Object> summary() {
        return service.institutionalSummary();
    }

    @GetMapping("/course/{courseId}/report")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<AttendanceStats> courseReport(@PathVariable Long courseId) {
        return service.courseStudentReport(courseId);
    }

    @GetMapping("/student/{studentId}")
    public Map<String, Object> studentAttendance(
            @PathVariable Long studentId,
            @AuthenticationPrincipal EduPulsePrincipal principal
    ) {
        if (principal.isStudent() && (principal.profileId() == null || !principal.profileId().equals(studentId))) {
            throw new AccessDeniedException("Students can only view their own attendance");
        }
        return Map.of(
                "overall", service.calculateStats(studentId, null),
                "byCourse", service.studentCourseBreakdown(studentId),
                "records", repo.findByStudentIdOrderByAttendanceDateDesc(studentId)
        );
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public Map<String, Object> myAttendance(@AuthenticationPrincipal EduPulsePrincipal principal) {
        Long sid = principal.profileId();
        if (sid == null) return Map.of("overall", new AttendanceStats(null, null, principal.fullName(), null, null, null, 0, 0, 0, 0, 0.0, false),
                "byCourse", List.of(), "records", List.of());
        return Map.of(
                "overall", service.calculateStats(sid, null),
                "byCourse", service.studentCourseBreakdown(sid),
                "records", repo.findByStudentIdOrderByAttendanceDateDesc(sid)
        );
    }

    @RestControllerAdvice
    static class Advice {
        @ExceptionHandler(IllegalArgumentException.class)
        ResponseEntity<ErrorResponse> bad(IllegalArgumentException ex, HttpServletRequest req) {
            return ResponseEntity.badRequest().body(ErrorResponse.of(400, "Bad Request", ex.getMessage(), req.getRequestURI()));
        }
        @ExceptionHandler(AccessDeniedException.class)
        ResponseEntity<ErrorResponse> denied(AccessDeniedException ex, HttpServletRequest req) {
            return ResponseEntity.status(403).body(ErrorResponse.of(403, "Forbidden", ex.getMessage(), req.getRequestURI()));
        }
    }
}

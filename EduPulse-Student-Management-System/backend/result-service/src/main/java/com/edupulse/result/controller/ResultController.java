package com.edupulse.result.controller;

import com.edupulse.common.dto.ErrorResponse;
import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.result.model.*;
import com.edupulse.result.repository.*;
import com.edupulse.result.risk.AcademicRiskEvaluator.RiskAssessment;
import com.edupulse.result.service.ResultService;
import com.edupulse.result.service.ResultService.MarksRequest;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class ResultController {

    private final ExaminationRepository examRepo;
    private final MarksEntryRepository marksRepo;
    private final SemesterResultRepository semResultRepo;
    private final AcademicInterventionRepository interventionRepo;
    private final ResultService service;

    public ResultController(ExaminationRepository examRepo, MarksEntryRepository marksRepo,
                            SemesterResultRepository semResultRepo, AcademicInterventionRepository interventionRepo,
                            ResultService service) {
        this.examRepo = examRepo;
        this.marksRepo = marksRepo;
        this.semResultRepo = semResultRepo;
        this.interventionRepo = interventionRepo;
        this.service = service;
    }

    public record InterventionStatusRequest(String status, String followUpNotes,
                                              BigDecimal currentAttendance, BigDecimal currentPercentage) {}

    // ---- Examinations ----
    @GetMapping("/exams")
    public List<Examination> listExams(@RequestParam(required = false) Long courseId) {
        return courseId != null ? examRepo.findByCourseId(courseId) : examRepo.findAll();
    }

    @PostMapping("/exams")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Examination> createExam(@RequestBody Examination exam) {
        return ResponseEntity.status(HttpStatus.CREATED).body(examRepo.save(exam));
    }

    @PostMapping("/exams/{examId}/publish")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public Examination publishExam(@PathVariable Long examId) {
        return service.publishExamResults(examId);
    }

    // ---- Marks ----
    @GetMapping("/marks")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<MarksEntry> listMarks(@RequestParam(required = false) Long examId,
                                      @RequestParam(required = false) Long courseId,
                                      @RequestParam(required = false) Long studentId) {
        if (examId != null) return marksRepo.findByExamination_Id(examId);
        if (courseId != null) return marksRepo.findByCourseId(courseId);
        if (studentId != null) return marksRepo.findByStudentId(studentId);
        return marksRepo.findAll();
    }

    @PostMapping("/marks")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<MarksEntry> enterMarks(@RequestBody MarksRequest req,
                                                 @AuthenticationPrincipal EduPulsePrincipal principal) {
        MarksRequest enriched = new MarksRequest(
                req.examinationId(), req.studentId(), req.studentRollNumber(), req.studentName(),
                req.departmentId(), req.departmentName(), req.internalMarks(), req.externalMarks(),
                req.enteredByFacultyId() != null ? req.enteredByFacultyId() : principal.profileId(),
                req.remarks()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(service.saveMarks(enriched));
    }

    @GetMapping("/marks/me")
    @PreAuthorize("hasRole('STUDENT')")
    public List<MarksEntry> myMarks(@AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.profileId() == null) return List.of();
        return marksRepo.findByStudentIdAndPublishedTrue(principal.profileId());
    }

    @GetMapping("/marks/student/{studentId}")
    public List<MarksEntry> studentMarks(@PathVariable Long studentId,
                                         @AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.isStudent()) {
            if (principal.profileId() == null || !principal.profileId().equals(studentId)) {
                throw new AccessDeniedException("Students can only view their own marks");
            }
            return marksRepo.findByStudentIdAndPublishedTrue(studentId);
        }
        return marksRepo.findByStudentId(studentId);
    }

    // ---- Semester Results ----
    @GetMapping("/results")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<SemesterResult> allResults() {
        return semResultRepo.findAll();
    }

    @GetMapping("/results/me")
    @PreAuthorize("hasRole('STUDENT')")
    public List<SemesterResult> myResults(@AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.profileId() == null) return List.of();
        return semResultRepo.findByStudentIdAndPublishedTrue(principal.profileId());
    }

    @GetMapping("/results/student/{studentId}")
    public List<SemesterResult> studentResults(@PathVariable Long studentId,
                                               @AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.isStudent()) {
            if (principal.profileId() == null || !principal.profileId().equals(studentId)) {
                throw new AccessDeniedException("Students can only view their own results");
            }
            return semResultRepo.findByStudentIdAndPublishedTrue(studentId);
        }
        return semResultRepo.findByStudentId(studentId);
    }

    // ---- Analytics & Academic Risk Prediction ----
    @GetMapping("/analytics/overview")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public Map<String, Object> analyticsOverview(HttpServletRequest req) {
        return service.institutionalAnalytics(req.getHeader("Authorization"));
    }

    @GetMapping("/analytics/risk")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<RiskAssessment> riskList(HttpServletRequest req) {
        return service.evaluateAllStudentsRisk(req.getHeader("Authorization"));
    }

    @GetMapping("/analytics/risk/me")
    @PreAuthorize("hasRole('STUDENT')")
    public RiskAssessment myRisk(HttpServletRequest req, @AuthenticationPrincipal EduPulsePrincipal principal) {
        return service.evaluateAllStudentsRisk(req.getHeader("Authorization")).stream()
                .filter(r -> principal.profileId() != null && principal.profileId().equals(r.studentId()))
                .findFirst()
                .orElse(new RiskAssessment(principal.profileId(), null, principal.fullName(), "LOW", 0,
                        "RULE_BASED_V1", 0, 0, 0, List.of("Insufficient records yet for risk analysis"),
                        "Keep attending classes and complete your upcoming assessments."));
    }

    // ---- Faculty Interventions ----
    @GetMapping("/interventions")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<AcademicIntervention> listInterventions(@RequestParam(required = false) Long studentId,
                                                        @RequestParam(required = false) Long facultyId) {
        if (studentId != null) return interventionRepo.findByStudentIdOrderByCreatedAtDesc(studentId);
        if (facultyId != null) return interventionRepo.findByFacultyIdOrderByCreatedAtDesc(facultyId);
        return interventionRepo.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/interventions/me")
    @PreAuthorize("hasRole('STUDENT')")
    public List<AcademicIntervention> myInterventions(@AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.profileId() == null) return List.of();
        return interventionRepo.findByStudentIdOrderByCreatedAtDesc(principal.profileId());
    }

    @PostMapping("/interventions")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<AcademicIntervention> createIntervention(
            @RequestBody AcademicIntervention body,
            @AuthenticationPrincipal EduPulsePrincipal principal
    ) {
        if (body.getFacultyId() == null) body.setFacultyId(principal.profileId() != null ? principal.profileId() : principal.userId());
        if (body.getFacultyName() == null || body.getFacultyName().isBlank()) body.setFacultyName(principal.fullName());
        if (body.getStatus() == null || body.getStatus().isBlank()) body.setStatus("OPEN");
        if (body.getTargetDate() == null) body.setTargetDate(LocalDate.now().plusWeeks(3));
        return ResponseEntity.status(HttpStatus.CREATED).body(service.createIntervention(body));
    }

    @PatchMapping("/interventions/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public AcademicIntervention updateIntervention(@PathVariable Long id, @RequestBody InterventionStatusRequest req) {
        AcademicIntervention iv = interventionRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Intervention not found"));
        if (req.status() != null && !req.status().isBlank()) iv.setStatus(req.status().toUpperCase());
        if (req.followUpNotes() != null) iv.setFollowUpNotes(req.followUpNotes());
        if (req.currentAttendance() != null) iv.setCurrentAttendance(req.currentAttendance());
        if (req.currentPercentage() != null) iv.setCurrentPercentage(req.currentPercentage());
        return interventionRepo.save(iv);
    }

    @RestControllerAdvice
    static class Advice {
        @ExceptionHandler(IllegalArgumentException.class)
        ResponseEntity<ErrorResponse> bad(IllegalArgumentException ex, HttpServletRequest req) {
            return ResponseEntity.badRequest().body(ErrorResponse.of(400, "Bad Request", ex.getMessage(), req.getRequestURI()));
        }
        @ExceptionHandler(ResponseStatusException.class)
        ResponseEntity<ErrorResponse> rse(ResponseStatusException ex, HttpServletRequest req) {
            return ResponseEntity.status(ex.getStatusCode())
                    .body(ErrorResponse.of(ex.getStatusCode().value(), ex.getStatusCode().toString(), ex.getReason(), req.getRequestURI()));
        }
        @ExceptionHandler(AccessDeniedException.class)
        ResponseEntity<ErrorResponse> denied(AccessDeniedException ex, HttpServletRequest req) {
            return ResponseEntity.status(403).body(ErrorResponse.of(403, "Forbidden", ex.getMessage(), req.getRequestURI()));
        }
    }
}

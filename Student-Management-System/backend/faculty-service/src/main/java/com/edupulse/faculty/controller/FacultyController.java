package com.edupulse.faculty.controller;

import com.edupulse.common.dto.ErrorResponse;
import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.faculty.model.Faculty;
import com.edupulse.faculty.model.FacultyCourseAssignment;
import com.edupulse.faculty.repository.FacultyCourseAssignmentRepository;
import com.edupulse.faculty.repository.FacultyRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/faculty")
public class FacultyController {

    private final FacultyRepository facultyRepo;
    private final FacultyCourseAssignmentRepository assignRepo;

    public FacultyController(FacultyRepository facultyRepo, FacultyCourseAssignmentRepository assignRepo) {
        this.facultyRepo = facultyRepo;
        this.assignRepo = assignRepo;
    }

    public record FacultyRequest(
            Long userId,
            @NotBlank String employeeCode,
            @NotBlank String firstName,
            @NotBlank String lastName,
            @NotBlank @Email String email,
            String phone,
            String designation,
            String qualification,
            String specialization,
            Long departmentId,
            String departmentName,
            String officeRoom,
            String status
    ) {}

    public record AssignmentRequest(
            @NotNull Long facultyId,
            @NotNull Long courseId,
            @NotBlank String courseCode,
            @NotBlank String courseTitle,
            Long semesterId,
            String section
    ) {}

    public record SelfUpdateRequest(String phone, String qualification, String specialization, String officeRoom) {}
    public record LinkUserRequest(@NotNull Long userId) {}

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public List<Faculty> list(@RequestParam(required = false) Long departmentId) {
        return departmentId != null ? facultyRepo.findByDepartmentId(departmentId) : facultyRepo.findAll();
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public Map<String, Object> summary() {
        return Map.of("totalFaculty", facultyRepo.count());
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('FACULTY')")
    public Faculty me(@AuthenticationPrincipal EduPulsePrincipal principal) {
        return facultyRepo.findByUserId(principal.userId())
                .or(() -> facultyRepo.findByEmailIgnoreCase(principal.email()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty profile not found"));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('FACULTY')")
    public Faculty updateMe(@AuthenticationPrincipal EduPulsePrincipal principal, @RequestBody SelfUpdateRequest req) {
        Faculty f = facultyRepo.findByUserId(principal.userId())
                .or(() -> facultyRepo.findByEmailIgnoreCase(principal.email()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty profile not found"));
        if (req.phone() != null) f.setPhone(req.phone());
        if (req.qualification() != null) f.setQualification(req.qualification());
        if (req.specialization() != null) f.setSpecialization(req.specialization());
        if (req.officeRoom() != null) f.setOfficeRoom(req.officeRoom());
        return facultyRepo.save(f);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY','STUDENT')")
    public Faculty getById(@PathVariable Long id) {
        return facultyRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty not found: " + id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Faculty> create(@Valid @RequestBody FacultyRequest req) {
        if (facultyRepo.existsByEmployeeCodeIgnoreCase(req.employeeCode())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Employee code already exists");
        }
        if (facultyRepo.existsByEmailIgnoreCase(req.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Faculty email already exists");
        }
        Faculty f = new Faculty();
        f.setUserId(req.userId());
        f.setEmployeeCode(req.employeeCode().trim().toUpperCase());
        f.setFirstName(req.firstName().trim());
        f.setLastName(req.lastName().trim());
        f.setEmail(req.email().trim().toLowerCase());
        f.setPhone(req.phone());
        f.setDesignation(req.designation() != null && !req.designation().isBlank() ? req.designation() : "Assistant Professor");
        f.setQualification(req.qualification());
        f.setSpecialization(req.specialization());
        f.setDepartmentId(req.departmentId());
        f.setDepartmentName(req.departmentName());
        f.setOfficeRoom(req.officeRoom());
        f.setStatus(req.status() != null && !req.status().isBlank() ? req.status().toUpperCase() : "ACTIVE");
        return ResponseEntity.status(HttpStatus.CREATED).body(facultyRepo.save(f));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Faculty update(@PathVariable Long id, @RequestBody FacultyRequest req) {
        Faculty f = facultyRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty not found"));
        if (req.firstName() != null && !req.firstName().isBlank()) f.setFirstName(req.firstName().trim());
        if (req.lastName() != null && !req.lastName().isBlank()) f.setLastName(req.lastName().trim());
        if (req.phone() != null) f.setPhone(req.phone());
        if (req.designation() != null && !req.designation().isBlank()) f.setDesignation(req.designation());
        if (req.qualification() != null) f.setQualification(req.qualification());
        if (req.specialization() != null) f.setSpecialization(req.specialization());
        if (req.departmentId() != null) f.setDepartmentId(req.departmentId());
        if (req.departmentName() != null) f.setDepartmentName(req.departmentName());
        if (req.officeRoom() != null) f.setOfficeRoom(req.officeRoom());
        if (req.status() != null && !req.status().isBlank()) f.setStatus(req.status().toUpperCase());
        return facultyRepo.save(f);
    }

    @PatchMapping("/{id}/user")
    @PreAuthorize("hasRole('ADMIN')")
    public Faculty linkUser(@PathVariable Long id, @Valid @RequestBody LinkUserRequest req) {
        Faculty f = facultyRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty not found: " + id));
        var existingByUser = facultyRepo.findByUserId(req.userId());
        if (existingByUser.isPresent() && !existingByUser.get().getId().equals(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Auth user ID " + req.userId() + " is already linked to another faculty profile");
        }
        if (f.getUserId() != null && !f.getUserId().equals(req.userId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Faculty profile is already linked to another auth user account");
        }
        f.setUserId(req.userId());
        return facultyRepo.save(f);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!facultyRepo.existsById(id)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty not found");
        facultyRepo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    // ---- Assignments ----
    @GetMapping("/assignments")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<FacultyCourseAssignment> allAssignments() {
        return assignRepo.findAll();
    }

    @GetMapping("/{facultyId}/assignments")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<FacultyCourseAssignment> byFaculty(@PathVariable Long facultyId) {
        return assignRepo.findByFacultyId(facultyId);
    }

    @GetMapping("/my-assignments")
    @PreAuthorize("hasRole('FACULTY')")
    public List<FacultyCourseAssignment> myAssignments(@AuthenticationPrincipal EduPulsePrincipal principal) {
        Long fid = principal.profileId();
        if (fid == null) {
            fid = facultyRepo.findByUserId(principal.userId())
                    .or(() -> facultyRepo.findByEmailIgnoreCase(principal.email()))
                    .map(Faculty::getId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty profile not found"));
        }
        return assignRepo.findByFacultyId(fid);
    }

    @GetMapping("/{facultyId}/assigned/{courseId}")
    public Map<String, Boolean> isAssigned(@PathVariable Long facultyId, @PathVariable Long courseId) {
        return Map.of("assigned", assignRepo.existsByFacultyIdAndCourseId(facultyId, courseId));
    }

    @PostMapping("/assignments")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<FacultyCourseAssignment> assign(@Valid @RequestBody AssignmentRequest req) {
        if (!facultyRepo.existsById(req.facultyId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Faculty not found");
        }
        String sec = (req.section() == null || req.section().isBlank()) ? "A" : req.section().trim().toUpperCase();
        if (assignRepo.existsByFacultyIdAndCourseIdAndSection(req.facultyId(), req.courseId(), sec)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Faculty already assigned to this course section");
        }
        FacultyCourseAssignment a = new FacultyCourseAssignment();
        a.setFacultyId(req.facultyId());
        a.setCourseId(req.courseId());
        a.setCourseCode(req.courseCode().trim().toUpperCase());
        a.setCourseTitle(req.courseTitle().trim());
        a.setSemesterId(req.semesterId());
        a.setSection(sec);
        return ResponseEntity.status(HttpStatus.CREATED).body(assignRepo.save(a));
    }

    @DeleteMapping("/assignments/{assignmentId}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> removeAssignment(@PathVariable Long assignmentId) {
        assignRepo.deleteById(assignmentId);
        return ResponseEntity.noContent().build();
    }

    @RestControllerAdvice
    static class Advice {
        @ExceptionHandler(ResponseStatusException.class)
        ResponseEntity<ErrorResponse> handle(ResponseStatusException ex, HttpServletRequest req) {
            return ResponseEntity.status(ex.getStatusCode())
                    .body(ErrorResponse.of(ex.getStatusCode().value(), ex.getStatusCode().toString(), ex.getReason(), req.getRequestURI()));
        }
    }
}

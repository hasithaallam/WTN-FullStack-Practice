package com.edupulse.student.controller;

import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.student.dto.StudentDtos.*;
import com.edupulse.student.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService service;

    public StudentController(StudentService service) {
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public Page<StudentResponse> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) Integer batchYear,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "id") String sortBy,
            @RequestParam(defaultValue = "asc") String direction
    ) {
        Sort sort = "desc".equalsIgnoreCase(direction) ? Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        return service.search(q, departmentId, semester, batchYear, status, PageRequest.of(page, size, sort));
    }

    @GetMapping("/all")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public List<StudentResponse> getAll() {
        return service.findAll();
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public StudentSummaryResponse summary() {
        return service.getSummary();
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public StudentResponse me(@AuthenticationPrincipal EduPulsePrincipal principal) {
        return service.getByUserOrEmail(principal.userId(), principal.email());
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('STUDENT')")
    public StudentResponse updateMe(
            @AuthenticationPrincipal EduPulsePrincipal principal,
            @Valid @RequestBody SelfProfileUpdateRequest req
    ) {
        return service.updateSelf(principal.userId(), principal.email(), req);
    }

    @GetMapping("/{id}")
    public StudentResponse getById(
            @PathVariable Long id,
            @AuthenticationPrincipal EduPulsePrincipal principal
    ) {
        StudentResponse student = service.getById(id);
        if (principal.isStudent()) {
            boolean ownsById = principal.profileId() != null && principal.profileId().equals(student.id());
            boolean ownsByUser = principal.userId() != null && principal.userId().equals(student.userId());
            boolean ownsByEmail = principal.email() != null && principal.email().equalsIgnoreCase(student.email());
            if (!ownsById && !ownsByUser && !ownsByEmail) {
                throw new AccessDeniedException("Students cannot access another student's profile");
            }
        }
        return student;
    }

    @PostMapping("/internal/provision")
    @PreAuthorize("hasRole('INTERNAL')")
    public ResponseEntity<StudentResponse> provisionInternal(@Valid @RequestBody ProvisionStudentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.provisionForUser(req));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<StudentResponse> create(@Valid @RequestBody CreateStudentRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(req));
    }

    @PatchMapping("/{id}/user")
    @PreAuthorize("hasRole('ADMIN')")
    public StudentResponse linkUser(@PathVariable Long id, @Valid @RequestBody LinkUserRequest req) {
        return service.linkUser(id, req.userId());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public StudentResponse update(@PathVariable Long id, @Valid @RequestBody UpdateStudentRequest req) {
        return service.update(id, req);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

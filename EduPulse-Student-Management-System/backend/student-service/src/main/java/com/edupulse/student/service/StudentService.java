package com.edupulse.student.service;

import com.edupulse.student.dto.StudentDtos.*;
import com.edupulse.student.exception.ApiException;
import com.edupulse.student.model.Student;
import com.edupulse.student.repository.StudentRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class StudentService {

    private final StudentRepository repo;

    public StudentService(StudentRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public Page<StudentResponse> search(String q, Long deptId, Integer sem, String status, Pageable pageable) {
        String cleanQ = (q == null || q.isBlank()) ? null : q.trim();
        String cleanStatus = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        return repo.search(cleanQ, deptId, sem, cleanStatus, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public List<StudentResponse> findAll() {
        return repo.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public StudentResponse getById(Long id) {
        return toResponse(repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found: " + id)));
    }

    @Transactional(readOnly = true)
    public StudentResponse getByUserOrEmail(Long userId, String email) {
        if (userId != null) {
            var opt = repo.findByUserId(userId);
            if (opt.isPresent()) return toResponse(opt.get());
        }
        if (email != null) {
            var opt = repo.findByEmailIgnoreCase(email);
            if (opt.isPresent()) return toResponse(opt.get());
        }
        throw new ApiException(HttpStatus.NOT_FOUND, "Student profile not found for this account");
    }

    @Transactional
    public StudentResponse create(CreateStudentRequest req) {
        if (repo.existsByRollNumberIgnoreCase(req.rollNumber())) {
            throw new ApiException(HttpStatus.CONFLICT, "Roll number already exists: " + req.rollNumber());
        }
        if (repo.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Student email already exists: " + req.email());
        }
        Student s = new Student();
        s.setUserId(req.userId());
        s.setRollNumber(req.rollNumber().trim().toUpperCase());
        s.setFirstName(req.firstName().trim());
        s.setLastName(req.lastName().trim());
        s.setEmail(req.email().trim().toLowerCase());
        s.setPhone(req.phone());
        s.setDateOfBirth(req.dateOfBirth());
        s.setGender(req.gender());
        s.setAddress(req.address());
        s.setDepartmentId(req.departmentId());
        s.setDepartmentName(req.departmentName());
        s.setProgram(req.program() != null && !req.program().isBlank() ? req.program() : "B.Tech");
        s.setCurrentSemester(req.currentSemester() != null ? req.currentSemester() : 1);
        s.setBatchYear(req.batchYear() != null ? req.batchYear() : 2024);
        s.setGuardianName(req.guardianName());
        s.setGuardianPhone(req.guardianPhone());
        s.setStatus(req.status() != null && !req.status().isBlank() ? req.status().toUpperCase() : "ACTIVE");
        return toResponse(repo.save(s));
    }

    @Transactional
    public StudentResponse update(Long id, UpdateStudentRequest req) {
        Student s = repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student not found: " + id));
        if (req.firstName() != null && !req.firstName().isBlank()) s.setFirstName(req.firstName().trim());
        if (req.lastName() != null && !req.lastName().isBlank()) s.setLastName(req.lastName().trim());
        if (req.phone() != null) s.setPhone(req.phone());
        if (req.dateOfBirth() != null) s.setDateOfBirth(req.dateOfBirth());
        if (req.gender() != null) s.setGender(req.gender());
        if (req.address() != null) s.setAddress(req.address());
        if (req.departmentId() != null) s.setDepartmentId(req.departmentId());
        if (req.departmentName() != null) s.setDepartmentName(req.departmentName());
        if (req.program() != null && !req.program().isBlank()) s.setProgram(req.program());
        if (req.currentSemester() != null) s.setCurrentSemester(req.currentSemester());
        if (req.batchYear() != null) s.setBatchYear(req.batchYear());
        if (req.guardianName() != null) s.setGuardianName(req.guardianName());
        if (req.guardianPhone() != null) s.setGuardianPhone(req.guardianPhone());
        if (req.status() != null && !req.status().isBlank()) s.setStatus(req.status().toUpperCase());
        return toResponse(repo.save(s));
    }

    @Transactional
    public StudentResponse updateSelf(Long userId, String email, SelfProfileUpdateRequest req) {
        Student s = repo.findByUserId(userId)
                .or(() -> repo.findByEmailIgnoreCase(email))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Student profile not found"));
        if (req.phone() != null) s.setPhone(req.phone());
        if (req.address() != null) s.setAddress(req.address());
        if (req.guardianName() != null) s.setGuardianName(req.guardianName());
        if (req.guardianPhone() != null) s.setGuardianPhone(req.guardianPhone());
        return toResponse(repo.save(s));
    }

    @Transactional
    public void delete(Long id) {
        if (!repo.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Student not found: " + id);
        }
        repo.deleteById(id);
    }

    @Transactional(readOnly = true)
    public StudentSummaryResponse getSummary() {
        Map<String, Long> byDept = new LinkedHashMap<>();
        for (Object[] row : repo.countByDepartment()) {
            byDept.put(String.valueOf(row[0]), ((Number) row[1]).longValue());
        }
        return new StudentSummaryResponse(repo.count(), repo.countByStatus("ACTIVE"), byDept);
    }

    private StudentResponse toResponse(Student s) {
        return new StudentResponse(
                s.getId(), s.getUserId(), s.getRollNumber(),
                s.getFirstName(), s.getLastName(),
                s.getFirstName() + " " + s.getLastName(),
                s.getEmail(), s.getPhone(), s.getDateOfBirth(), s.getGender(),
                s.getAddress(), s.getDepartmentId(), s.getDepartmentName(),
                s.getProgram(), s.getCurrentSemester(), s.getBatchYear(),
                s.getGuardianName(), s.getGuardianPhone(), s.getStatus(),
                s.getCreatedAt() != null ? s.getCreatedAt().toString() : null
        );
    }
}

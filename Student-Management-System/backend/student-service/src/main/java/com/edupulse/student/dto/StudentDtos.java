package com.edupulse.student.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public class StudentDtos {

    public record CreateStudentRequest(
            Long userId,
            @NotBlank @Size(max = 40) String rollNumber,
            @NotBlank @Size(max = 80) String firstName,
            @NotBlank @Size(max = 80) String lastName,
            @NotBlank @Email String email,
            @Size(max = 25) String phone,
            LocalDate dateOfBirth,
            @Size(max = 20) String gender,
            @Size(max = 300) String address,
            Long departmentId,
            String departmentName,
            @Size(max = 100) String program,
            @Min(1) @Max(12) Integer currentSemester,
            @Min(2000) @Max(2100) Integer batchYear,
            @Size(max = 120) String guardianName,
            @Size(max = 25) String guardianPhone,
            String status
    ) {}

    public record UpdateStudentRequest(
            @Size(max = 80) String firstName,
            @Size(max = 80) String lastName,
            @Size(max = 25) String phone,
            LocalDate dateOfBirth,
            @Size(max = 20) String gender,
            @Size(max = 300) String address,
            Long departmentId,
            String departmentName,
            @Size(max = 100) String program,
            @Min(1) @Max(12) Integer currentSemester,
            @Min(2000) @Max(2100) Integer batchYear,
            @Size(max = 120) String guardianName,
            @Size(max = 25) String guardianPhone,
            String status
    ) {}

    public record ProvisionStudentRequest(
            @NotNull Long userId,
            @NotBlank @Size(min = 2, max = 160) String fullName,
            @NotBlank @Email String email
    ) {}

    public record LinkUserRequest(
            @NotNull Long userId
    ) {}

    public record SelfProfileUpdateRequest(
            @Size(max = 25) String phone,
            @Size(max = 300) String address,
            @Size(max = 120) String guardianName,
            @Size(max = 25) String guardianPhone
    ) {}

    public record StudentResponse(
            Long id,
            Long userId,
            String rollNumber,
            String firstName,
            String lastName,
            String fullName,
            String email,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            String address,
            Long departmentId,
            String departmentName,
            String program,
            Integer currentSemester,
            Integer batchYear,
            String guardianName,
            String guardianPhone,
            String status,
            String createdAt
    ) {}

    public record StudentSummaryResponse(
            long totalStudents,
            long activeStudents,
            java.util.Map<String, Long> byDepartment
    ) {}
}

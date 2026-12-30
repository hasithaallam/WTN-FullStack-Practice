package com.edupulse.student.service;

import com.edupulse.student.dto.StudentDtos.*;
import com.edupulse.student.exception.ApiException;
import com.edupulse.student.model.Student;
import com.edupulse.student.repository.StudentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class StudentServiceTest {

    @Test
    void createStudent_duplicateRollThrowsConflict() {
        StudentRepository repo = mock(StudentRepository.class);
        when(repo.existsByRollNumberIgnoreCase("CS2024001")).thenReturn(true);
        StudentService svc = new StudentService(repo);
        CreateStudentRequest req = new CreateStudentRequest(null, "CS2024001", "A", "B", "a@b.edu",
                null, LocalDate.of(2004, 1, 1), "Female", null, 1L, "CSE", "B.Tech", 5, 2024, null, null, "ACTIVE");
        ApiException ex = assertThrows(ApiException.class, () -> svc.create(req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    }

    @Test
    void updateSelf_onlyChangesPermittedFields() {
        StudentRepository repo = mock(StudentRepository.class);
        Student existing = new Student();
        existing.setId(1L);
        existing.setUserId(4L);
        existing.setEmail("student@edupulse.edu");
        existing.setFirstName("Hasitha");
        existing.setLastName("Allam");
        existing.setRollNumber("CS2024001");
        existing.setCurrentSemester(5);
        when(repo.findByUserId(4L)).thenReturn(Optional.of(existing));
        when(repo.save(any(Student.class))).thenAnswer(i -> i.getArgument(0));

        StudentService svc = new StudentService(repo);
        StudentResponse res = svc.updateSelf(4L, "student@edupulse.edu",
                new SelfProfileUpdateRequest("+91-9999988888", "New Address", "Guardian X", "+91-8888877777"));

        assertEquals("+91-9999988888", res.phone());
        assertEquals("New Address", res.address());
        assertEquals(5, res.currentSemester());
    }
}

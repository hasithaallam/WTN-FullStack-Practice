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

    @Test
    void provisionForUser_createsProfileAndIsIdempotent() {
        StudentRepository repo = mock(StudentRepository.class);
        when(repo.findByUserId(15L)).thenReturn(Optional.empty());
        when(repo.findByEmailIgnoreCase("new@edupulse.edu")).thenReturn(Optional.empty());
        when(repo.existsByRollNumberIgnoreCase(anyString())).thenReturn(false);
        when(repo.save(any(Student.class))).thenAnswer(inv -> {
            Student s = inv.getArgument(0);
            s.setId(9L);
            return s;
        });

        StudentService svc = new StudentService(repo);
        StudentResponse created = svc.provisionForUser(new ProvisionStudentRequest(15L, "Ravi Teja", "new@edupulse.edu"));
        assertEquals(9L, created.id());
        assertEquals(15L, created.userId());
        assertEquals("Ravi", created.firstName());
        assertEquals("Teja", created.lastName());
        assertTrue(created.rollNumber().endsWith("0015"));

        // Retry returns existing record without creating a duplicate
        Student existing = new Student();
        existing.setId(9L); existing.setUserId(15L); existing.setRollNumber(created.rollNumber());
        existing.setFirstName("Ravi"); existing.setLastName("Teja"); existing.setEmail("new@edupulse.edu");
        when(repo.findByUserId(15L)).thenReturn(Optional.of(existing));

        StudentResponse second = svc.provisionForUser(new ProvisionStudentRequest(15L, "Ravi Teja", "new@edupulse.edu"));
        assertEquals(9L, second.id());
        verify(repo, times(1)).save(any(Student.class));
    }

    @Test
    void provisionForUser_linksExistingStudentByEmailWithoutDuplicate() {
        StudentRepository repo = mock(StudentRepository.class);
        Student preExisting = new Student();
        preExisting.setId(5L); preExisting.setUserId(null); preExisting.setRollNumber("CS2026005");
        preExisting.setFirstName("Kiran"); preExisting.setLastName("Rao"); preExisting.setEmail("kiran@edupulse.edu");
        when(repo.findByUserId(22L)).thenReturn(Optional.empty());
        when(repo.findByEmailIgnoreCase("kiran@edupulse.edu")).thenReturn(Optional.of(preExisting));
        when(repo.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));

        StudentService svc = new StudentService(repo);
        StudentResponse linked = svc.provisionForUser(new ProvisionStudentRequest(22L, "Kiran Rao", "kiran@edupulse.edu"));
        assertEquals(5L, linked.id());
        assertEquals(22L, linked.userId());
    }

    @Test
    void linkUser_linksAndRejectsConflictingUserId() {
        StudentRepository repo = mock(StudentRepository.class);
        Student s1 = new Student();
        s1.setId(1L); s1.setRollNumber("CS01"); s1.setFirstName("A"); s1.setLastName("B"); s1.setEmail("a@edupulse.edu");
        Student s2 = new Student();
        s2.setId(2L); s2.setUserId(99L); s2.setRollNumber("CS02"); s2.setFirstName("C"); s2.setLastName("D"); s2.setEmail("c@edupulse.edu");

        when(repo.findById(1L)).thenReturn(Optional.of(s1));
        when(repo.findByUserId(99L)).thenReturn(Optional.of(s2));
        StudentService svc = new StudentService(repo);
        ApiException ex = assertThrows(ApiException.class, () -> svc.linkUser(1L, 99L));
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());

        when(repo.findByUserId(55L)).thenReturn(Optional.empty());
        when(repo.save(any(Student.class))).thenAnswer(inv -> inv.getArgument(0));
        StudentResponse ok = svc.linkUser(1L, 55L);
        assertEquals(55L, ok.userId());
    }
}

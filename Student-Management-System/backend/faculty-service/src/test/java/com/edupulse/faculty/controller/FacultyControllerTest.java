package com.edupulse.faculty.controller;

import com.edupulse.faculty.model.Faculty;
import com.edupulse.faculty.model.FacultyCourseAssignment;
import com.edupulse.faculty.repository.FacultyCourseAssignmentRepository;
import com.edupulse.faculty.repository.FacultyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class FacultyControllerTest {

    private FacultyRepository facultyRepo;
    private FacultyCourseAssignmentRepository assignRepo;
    private FacultyController controller;

    @BeforeEach
    void setUp() {
        facultyRepo = mock(FacultyRepository.class);
        assignRepo = mock(FacultyCourseAssignmentRepository.class);
        controller = new FacultyController(facultyRepo, assignRepo);
    }

    @Test
    void create_duplicateEmployeeCodeThrowsConflict() {
        when(facultyRepo.existsByEmployeeCodeIgnoreCase("FAC001")).thenReturn(true);
        var req = new FacultyController.FacultyRequest(
                null, "FAC001", "Rajesh", "Sharma", "fac@edupulse.edu",
                null, "Professor", null, null, 1L, "CSE", "CS-101", "ACTIVE"
        );
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> controller.create(req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void assign_duplicateAssignmentThrowsConflict() {
        when(facultyRepo.existsById(1L)).thenReturn(true);
        when(assignRepo.existsByFacultyIdAndCourseIdAndSection(1L, 10L, "A")).thenReturn(true);
        var req = new FacultyController.AssignmentRequest(1L, 10L, "CS501", "Full Stack", 1L, "a");
        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> controller.assign(req));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void assign_validAssignmentReturnsCreatedAndChecksMapping() {
        when(facultyRepo.existsById(1L)).thenReturn(true);
        when(assignRepo.existsByFacultyIdAndCourseIdAndSection(1L, 10L, "A")).thenReturn(false);
        when(assignRepo.save(any(FacultyCourseAssignment.class))).thenAnswer(inv -> inv.getArgument(0));
        when(assignRepo.existsByFacultyIdAndCourseId(1L, 10L)).thenReturn(true);

        var resp = controller.assign(new FacultyController.AssignmentRequest(1L, 10L, "cs501", "Full Stack", 1L, null));
        assertEquals(HttpStatus.CREATED, resp.getStatusCode());
        assertEquals("CS501", resp.getBody().getCourseCode());
        assertEquals("A", resp.getBody().getSection());
        assertEquals(Map.of("assigned", true), controller.isAssigned(1L, 10L));
    }

    @Test
    void create_validFacultyPersistsNormalizedFields() {
        when(facultyRepo.existsByEmployeeCodeIgnoreCase("FAC009")).thenReturn(false);
        when(facultyRepo.existsByEmailIgnoreCase("new@edupulse.edu")).thenReturn(false);
        when(facultyRepo.save(any(Faculty.class))).thenAnswer(inv -> inv.getArgument(0));

        var resp = controller.create(new FacultyController.FacultyRequest(
                9L, "fac009", "Neha", "Rao", "NEW@edupulse.edu",
                null, null, "M.Tech", "Cloud", 1L, "CSE", "CS-202", null
        ));
        assertEquals(HttpStatus.CREATED, resp.getStatusCode());
        assertEquals("FAC009", resp.getBody().getEmployeeCode());
        assertEquals("new@edupulse.edu", resp.getBody().getEmail());
        assertEquals("Assistant Professor", resp.getBody().getDesignation());
    }
}

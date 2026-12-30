package com.edupulse.course.controller;

import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.course.model.*;
import com.edupulse.course.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Field;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class CourseControllerTest {

    private DepartmentRepository deptRepo;
    private SemesterRepository semRepo;
    private CourseRepository courseRepo;
    private EnrollmentRepository enrollRepo;
    private KafkaTemplate<String, String> kafka;
    private CourseController controller;

    private Course activeCourse;
    private Semester semester;

    @SuppressWarnings("unchecked")
    @BeforeEach
    void setUp() throws Exception {
        deptRepo = mock(DepartmentRepository.class);
        semRepo = mock(SemesterRepository.class);
        courseRepo = mock(CourseRepository.class);
        enrollRepo = mock(EnrollmentRepository.class);
        kafka = mock(KafkaTemplate.class);
        controller = new CourseController(deptRepo, semRepo, courseRepo, enrollRepo, kafka, true);

        semester = new Semester();
        setId(semester, 1L);
        semester.setName("Semester 5");

        activeCourse = new Course();
        setId(activeCourse, 10L);
        activeCourse.setCode("CS501");
        activeCourse.setTitle("Full Stack Web Development");
        activeCourse.setSemester(semester);
        activeCourse.setMaxCapacity(2);
        activeCourse.setActive(true);
    }

    private void setId(Object target, Long id) throws Exception {
        Field f = target.getClass().getDeclaredField("id");
        f.setAccessible(true);
        f.set(target, id);
    }

    @Test
    void enroll_duplicateEnrollmentThrowsConflict() {
        when(courseRepo.findById(10L)).thenReturn(Optional.of(activeCourse));
        when(enrollRepo.existsByStudentIdAndCourse_IdAndSemester_Id(1L, 10L, 1L)).thenReturn(true);

        var principal = new EduPulsePrincipal(4L, "student@edupulse.edu", "Hasitha", "STUDENT", 1L);
        var req = new CourseController.EnrollReq(1L, "CS2024001", "Hasitha", 10L, null);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> controller.enroll(req, principal));
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(kafka, never()).send(anyString(), anyString(), anyString());
    }

    @Test
    void enroll_studentCannotEnrollAnotherStudent() {
        var principal = new EduPulsePrincipal(4L, "student@edupulse.edu", "Hasitha", "STUDENT", 1L);
        var req = new CourseController.EnrollReq(2L, "CS2024002", "Arjun", 10L, null);
        assertThrows(AccessDeniedException.class, () -> controller.enroll(req, principal));
    }

    @Test
    void enroll_courseAtCapacityThrowsBadRequest() {
        when(courseRepo.findById(10L)).thenReturn(Optional.of(activeCourse));
        when(enrollRepo.existsByStudentIdAndCourse_IdAndSemester_Id(1L, 10L, 1L)).thenReturn(false);
        when(enrollRepo.countByCourse_IdAndStatus(10L, "ENROLLED")).thenReturn(2L);

        var principal = new EduPulsePrincipal(4L, "student@edupulse.edu", "Hasitha", "STUDENT", 1L);
        var req = new CourseController.EnrollReq(1L, "CS2024001", "Hasitha", 10L, null);

        ResponseStatusException ex = assertThrows(ResponseStatusException.class, () -> controller.enroll(req, principal));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
    }

    @Test
    void enroll_validEnrollmentSavesAndPublishesKafkaEvent() {
        when(courseRepo.findById(10L)).thenReturn(Optional.of(activeCourse));
        when(enrollRepo.existsByStudentIdAndCourse_IdAndSemester_Id(1L, 10L, 1L)).thenReturn(false);
        when(enrollRepo.countByCourse_IdAndStatus(10L, "ENROLLED")).thenReturn(1L);
        when(enrollRepo.save(any(Enrollment.class))).thenAnswer(inv -> inv.getArgument(0));

        var principal = new EduPulsePrincipal(4L, "student@edupulse.edu", "Hasitha", "STUDENT", 1L);
        var req = new CourseController.EnrollReq(1L, "CS2024001", "Hasitha", 10L, null);

        var resp = controller.enroll(req, principal);
        assertEquals(HttpStatus.CREATED, resp.getStatusCode());
        assertEquals("ENROLLED", resp.getBody().getStatus());
        verify(kafka, times(1)).send(eq(EventTopics.ENROLLMENT_COMPLETED), anyString(), anyString());
    }
}

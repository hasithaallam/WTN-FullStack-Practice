
package com.wipro.student_management.service;

import com.wipro.student_management.model.Student;
import com.wipro.student_management.model.Course;
import com.wipro.student_management.model.Address;
import com.wipro.student_management.model.Department;

import com.wipro.student_management.repository.StudentRepository;
import com.wipro.student_management.repository.CourseRepository;
import com.wipro.student_management.repository.AddressRepository;
import com.wipro.student_management.repository.DepartmentRepository;

import com.wipro.student_management.exception.StudentNotFoundException;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StudentServiceTest {

    @Mock
    private StudentRepository studentRepository;

    @Mock
    private CourseRepository courseRepository;

    @Mock
    private AddressRepository addressRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @InjectMocks
    private StudentService studentService;

    private Student student;

    @BeforeEach
    void setUp() {
        student = new Student(
                1L,
                "Hasitha",
                "CSE",
                "hasitha@gmail.com",
                85.0
        );
    }

    @Test
    void testGetAllStudents() {
        when(studentRepository.findAll()).thenReturn(List.of(student));

        List<Student> result = studentService.getAllStudents();

        assertEquals(1, result.size());
        assertEquals("Hasitha", result.get(0).getStudentName());

        verify(studentRepository, times(1)).findAll();
    }

    @Test
    void testGetStudentById() {
        when(studentRepository.findById(1L))
                .thenReturn(Optional.of(student));

        Student result = studentService.getStudentById(1L);

        assertEquals("Hasitha", result.getStudentName());
        verify(studentRepository).findById(1L);
    }

    @Test
    void testGetStudentByIdNotFound() {
        when(studentRepository.findById(999L))
                .thenReturn(Optional.empty());

        assertThrows(
                StudentNotFoundException.class,
                () -> studentService.getStudentById(999L)
        );
    }

    @Test
    void testAddStudent() {
        when(studentRepository.save(any(Student.class)))
                .thenReturn(student);

        Student result = studentService.addStudent(student);

        assertNotNull(result);
        assertEquals("Hasitha", result.getStudentName());
        verify(studentRepository).save(student);
    }

    @Test
    void testDeleteStudent() {
        when(studentRepository.findById(1L))
                .thenReturn(Optional.of(student));

        boolean result = studentService.deleteStudent(1L);

        assertTrue(result);
        verify(studentRepository).delete(student);
    }
}


package com.wipro.student_management.controller;

import com.wipro.student_management.model.Student;
import com.wipro.student_management.service.StudentService;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;

@WebMvcTest(StudentController.class)
class StudentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private StudentService studentService;

    @Test
    void testGetAllStudents() throws Exception {
        Student student = new Student(
                1L, "Hasitha", "CSE", "hasitha@gmail.com", 85.0
        );

        when(studentService.getAllStudents()).thenReturn(List.of(student));

        mockMvc.perform(get("/api/students"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].studentName").value("Hasitha"));
    }

    @Test
    void testGetStudentById() throws Exception {
        Student student = new Student(
                1L, "Hasitha", "CSE", "hasitha@gmail.com", 85.0
        );

        when(studentService.getStudentById(1L)).thenReturn(student);

        mockMvc.perform(get("/api/students/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.studentName").value("Hasitha"));
    }

    @Test
    void testAddStudent() throws Exception {
        Student savedStudent = new Student(
                1L, "Hasitha", "CSE", "hasitha@gmail.com", 85.0
        );

        when(studentService.addStudent(any(Student.class)))
                .thenReturn(savedStudent);

        String studentJson = """
                {
                    "studentName": "Hasitha",
                    "department": "CSE",
                    "email": "hasitha@gmail.com",
                    "marks": 85.0
                }
                """;

        mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.studentId").value(1))
                .andExpect(jsonPath("$.studentName").value("Hasitha"));
    }

    @Test
    void testAddStudentWithInvalidEmail() throws Exception {

        String studentJson = """
                {
                    "studentName": "Hasitha",
                    "department": "CSE",
                    "email": "invalid-email",
                    "marks": 85.0
                }
                """;

        mockMvc.perform(post("/api/students")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(studentJson))
                .andExpect(status().isBadRequest());
    }
}

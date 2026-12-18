
package com.wipro.student_management.controller;

import com.wipro.student_management.model.Student;
import com.wipro.student_management.service.StudentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.util.List;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    // GET: Retrieve all students
    @GetMapping
    public ResponseEntity<List<Student>> getAllStudents() {
        return ResponseEntity.ok(studentService.getAllStudents());
    }

    // GET: Retrieve student by ID
    @GetMapping("/{id}")
    public ResponseEntity<Student> getStudentById(@PathVariable Long id) {
        Student student = studentService.getStudentById(id);
        return ResponseEntity.ok(student);
    }

    // POST: Add a new student with validation
    @PostMapping
    public ResponseEntity<Student> addStudent(
            @Valid @RequestBody Student student) {

        Student savedStudent = studentService.addStudent(student);

        return ResponseEntity.status(HttpStatus.CREATED).body(savedStudent);
    }

    // PUT: Update student with validation
    @PutMapping("/{id}")
    public ResponseEntity<Student> updateStudent(
            @PathVariable Long id,
            @Valid @RequestBody Student student) {

        Student updatedStudent = studentService.updateStudent(id, student);

        return ResponseEntity.ok(updatedStudent);
    }

    // DELETE: Delete student
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudent(@PathVariable Long id) {
        studentService.deleteStudent(id);
        return ResponseEntity.noContent().build();
    }

    // GET: Find students by department
    @GetMapping("/department/{department}")
    public ResponseEntity<List<Student>> getStudentsByDepartment(
            @PathVariable String department) {
        return ResponseEntity.ok(
                studentService.getStudentsByDepartment(department));
    }

    // GET: Find students by name
    @GetMapping("/name/{studentName}")
    public ResponseEntity<List<Student>> getStudentsByName(
            @PathVariable String studentName) {
        return ResponseEntity.ok(
                studentService.getStudentsByName(studentName));
    }

    // GET: Find students with marks greater than given value
    @GetMapping("/marks-greater-than/{marks}")
    public ResponseEntity<List<Student>> getStudentsWithMarksGreaterThan(
            @PathVariable double marks) {
        return ResponseEntity.ok(
                studentService.getStudentsWithMarksGreaterThan(marks));
    }

    // GET: Pagination and Sorting
    @GetMapping("/page")
    public ResponseEntity<Page<Student>> getStudentsWithPagination(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size,
            @RequestParam(defaultValue = "studentName") String sortBy,
            @RequestParam(defaultValue = "asc") String direction) {

        Sort sort = direction.equalsIgnoreCase("desc")
                ? Sort.by(sortBy).descending()
                : Sort.by(sortBy).ascending();

        PageRequest pageRequest = PageRequest.of(page, size, sort);

        return ResponseEntity.ok(
                studentService.getStudentsWithPagination(pageRequest));
    }

    // JPQL 1: Find students by department
    @GetMapping("/jpql/department/{department}")
    public ResponseEntity<List<Student>> getStudentsUsingJPQLByDepartment(
            @PathVariable String department) {
        return ResponseEntity.ok(
                studentService.getStudentsUsingJPQLByDepartment(department));
    }

    // JPQL 2: Find students by marks greater than
    @GetMapping("/jpql/marks-greater-than/{marks}")
    public ResponseEntity<List<Student>> getStudentsUsingJPQLByMarks(
            @PathVariable double marks) {
        return ResponseEntity.ok(
                studentService.getStudentsUsingJPQLByMarks(marks));
    }

    // JPQL 3: Find students by name
    @GetMapping("/jpql/name/{name}")
    public ResponseEntity<List<Student>> getStudentsUsingJPQLByName(
            @PathVariable String name) {
        return ResponseEntity.ok(
                studentService.getStudentsUsingJPQLByName(name));
    }

    // JPQL 4: Find students between marks
    @GetMapping("/jpql/marks-between")
    public ResponseEntity<List<Student>> getStudentsBetweenMarks(
            @RequestParam double minMarks,
            @RequestParam double maxMarks) {
        return ResponseEntity.ok(
                studentService.getStudentsBetweenMarks(minMarks, maxMarks));
    }

    // JPQL 5: Sort students by marks
    @GetMapping("/jpql/sort-by-marks")
    public ResponseEntity<List<Student>> getAllStudentsOrderByMarks() {
        return ResponseEntity.ok(
                studentService.getAllStudentsOrderByMarks());
    }

    // PUT: Assign Course to Student
    @PutMapping("/{studentId}/course/{courseId}")
    public ResponseEntity<Student> assignCourseToStudent(
            @PathVariable Long studentId,
            @PathVariable Long courseId) {
        return ResponseEntity.ok(
                studentService.assignCourseToStudent(studentId, courseId));
    }

    // PUT: Assign Multiple Courses to Student
    @PutMapping("/{studentId}/courses")
    public ResponseEntity<Student> assignMultipleCoursesToStudent(
            @PathVariable Long studentId,
            @RequestBody List<Long> courseIds) {
        return ResponseEntity.ok(
                studentService.assignMultipleCoursesToStudent(
                        studentId, courseIds));
    }

    // PUT: Assign Address to Student
    @PutMapping("/{studentId}/address/{addressId}")
    public ResponseEntity<Student> assignAddressToStudent(
            @PathVariable Long studentId,
            @PathVariable Long addressId) {
        return ResponseEntity.ok(
                studentService.assignAddressToStudent(studentId, addressId));
    }

    // PUT: Assign Department to Student
    @PutMapping("/{studentId}/department/{departmentId}")
    public ResponseEntity<Student> assignDepartmentToStudent(
            @PathVariable Long studentId,
            @PathVariable Long departmentId) {
        return ResponseEntity.ok(
                studentService.assignDepartmentToStudent(
                        studentId, departmentId));
    }
}

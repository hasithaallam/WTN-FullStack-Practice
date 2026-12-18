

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
import com.wipro.student_management.exception.ResourceNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

@Service
public class StudentService {

    private final StudentRepository studentRepository;
    private final CourseRepository courseRepository;
    private final AddressRepository addressRepository;
    private final DepartmentRepository departmentRepository;

    public StudentService(StudentRepository studentRepository,
                          CourseRepository courseRepository,
                          AddressRepository addressRepository,
                          DepartmentRepository departmentRepository) {
        this.studentRepository = studentRepository;
        this.courseRepository = courseRepository;
        this.addressRepository = addressRepository;
        this.departmentRepository = departmentRepository;
    }

    public List<Student> getAllStudents() {
        return studentRepository.findAll();
    }

    // Get Student By ID

    public Student getStudentById(Long id) {
        return studentRepository.findById(id)
                .orElseThrow(() -> new StudentNotFoundException(
                        "Student not found with ID: " + id));
    }

    // Add Student

    public Student addStudent(Student student) {
        student.setStudentId(null);
        return studentRepository.save(student);
    }

    // Update Student

    public Student updateStudent(Long id, Student updatedStudent) {
        Student existingStudent = getStudentById(id);

        existingStudent.setStudentName(updatedStudent.getStudentName());
        existingStudent.setDepartment(updatedStudent.getDepartment());
        existingStudent.setEmail(updatedStudent.getEmail());
        existingStudent.setMarks(updatedStudent.getMarks());

        return studentRepository.save(existingStudent);
    }

    // Delete Student

    public boolean deleteStudent(Long id) {
        Student student = getStudentById(id);
        studentRepository.delete(student);
        return true;
    }

    // Custom Repository Methods

    public List<Student> getStudentsByDepartment(String department) {
        return studentRepository.findByDepartment(department);
    }

    public List<Student> getStudentsByName(String studentName) {
        return studentRepository.findByStudentName(studentName);
    }

    public List<Student> getStudentsWithMarksGreaterThan(double marks) {
        return studentRepository.findByMarksGreaterThan(marks);
    }

    // Pagination and Sorting

    public Page<Student> getStudentsWithPagination(Pageable pageable) {
        return studentRepository.findAll(pageable);
    }

    // Custom JPQL Query Methods

    public List<Student> getStudentsUsingJPQLByDepartment(String department) {
        return studentRepository.findStudentsUsingJPQLByDepartment(department);
    }

    public List<Student> getStudentsUsingJPQLByMarks(double marks) {
        return studentRepository.findStudentsUsingJPQLByMarks(marks);
    }

    public List<Student> getStudentsUsingJPQLByName(String name) {
        return studentRepository.findStudentsUsingJPQLByName(name);
    }

    public List<Student> getStudentsBetweenMarks(
            double minMarks, double maxMarks) {
        return studentRepository.findStudentsBetweenMarks(minMarks, maxMarks);
    }

    public List<Student> getAllStudentsOrderByMarks() {
        return studentRepository.findAllStudentsOrderByMarks();
    }

    // Assign Course to Student (Many-to-One)

    public Student assignCourseToStudent(Long studentId, Long courseId) {
        Student student = getStudentById(studentId);

        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Course not found with ID: " + courseId));

        student.setCourse(course);
        return studentRepository.save(student);
    }

    // Assign Multiple Courses to Student (Many-to-Many)

    public Student assignMultipleCoursesToStudent(
            Long studentId, List<Long> courseIds) {

        Student student = getStudentById(studentId);

        List<Course> courses = courseRepository.findAllById(courseIds);

        if (courses.size() != courseIds.size()) {
            throw new ResourceNotFoundException(
                    "One or more courses were not found");
        }

        student.setCourses(courses);
        return studentRepository.save(student);
    }

    // Assign Address to Student (One-to-One)

    public Student assignAddressToStudent(Long studentId, Long addressId) {
        Student student = getStudentById(studentId);

        Address address = addressRepository.findById(addressId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Address not found with ID: " + addressId));

        student.setAddress(address);
        return studentRepository.save(student);
    }

    // Assign Department to Student (Many-to-One)

    public Student assignDepartmentToStudent(Long studentId, Long departmentId) {
        Student student = getStudentById(studentId);

        Department department = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Department not found with ID: " + departmentId));

        student.setDepartmentEntity(department);
        return studentRepository.save(student);
    }
}


package com.wipro.student_management.service;

import com.wipro.student_management.model.Student;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class StudentService {

    private final List<Student> students = new ArrayList<>();

    public List<Student> getAllStudents() {
        return students;
    }

    public Student getStudentById(Long id) {
        return students.stream()
                .filter(student -> student.getStudentId().equals(id))
                .findFirst()
                .orElse(null);
    }

    public Student addStudent(Student student) {
        students.add(student);
        return student;
    }

    public Student updateStudent(Long id, Student updatedStudent) {
        Student existingStudent = getStudentById(id);

        if (existingStudent == null) {
            return null;
        }

        existingStudent.setStudentName(updatedStudent.getStudentName());
        existingStudent.setDepartment(updatedStudent.getDepartment());
        existingStudent.setEmail(updatedStudent.getEmail());
        existingStudent.setMarks(updatedStudent.getMarks());

        return existingStudent;
    }

    public boolean deleteStudent(Long id) {
        return students.removeIf(
                student -> student.getStudentId().equals(id)
        );
    }
}

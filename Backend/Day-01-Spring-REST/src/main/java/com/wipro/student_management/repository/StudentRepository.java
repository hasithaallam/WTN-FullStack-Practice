
package com.wipro.student_management.repository;

import com.wipro.student_management.model.Student;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Long> {

    // Derived Query Methods

    List<Student> findByDepartment(String department);

    List<Student> findByStudentName(String studentName);

    List<Student> findByMarksGreaterThan(double marks);

    // Pagination
    Page<Student> findAll(Pageable pageable);

    // Custom JPQL Queries

    // 1. Find students by department
    @Query("SELECT s FROM Student s WHERE s.department = :department")
    List<Student> findStudentsUsingJPQLByDepartment(
            @Param("department") String department);

    // 2. Find students whose marks are greater than given value
    @Query("SELECT s FROM Student s WHERE s.marks > :marks")
    List<Student> findStudentsUsingJPQLByMarks(
            @Param("marks") double marks);

    // 3. Find students by name (case-insensitive)
    @Query("SELECT s FROM Student s WHERE LOWER(s.studentName) = LOWER(:name)")
    List<Student> findStudentsUsingJPQLByName(
            @Param("name") String name);

    // 4. Find students with marks between two values
    @Query("SELECT s FROM Student s WHERE s.marks BETWEEN :minMarks AND :maxMarks")
    List<Student> findStudentsBetweenMarks(
            @Param("minMarks") double minMarks,
            @Param("maxMarks") double maxMarks);

    // 5. Find all students ordered by marks descending
    @Query("SELECT s FROM Student s ORDER BY s.marks DESC")
    List<Student> findAllStudentsOrderByMarks();
}

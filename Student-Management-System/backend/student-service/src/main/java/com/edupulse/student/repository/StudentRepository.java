package com.edupulse.student.repository;

import com.edupulse.student.model.Student;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    Optional<Student> findByUserId(Long userId);
    Optional<Student> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRollNumberIgnoreCase(String rollNumber);

    @Query("""
            SELECT s FROM Student s
            WHERE (:q IS NULL OR LOWER(s.firstName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(s.lastName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(s.rollNumber) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(s.email) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:departmentId IS NULL OR s.departmentId = :departmentId)
              AND (:semester IS NULL OR s.currentSemester = :semester)
              AND (:batchYear IS NULL OR s.batchYear = :batchYear)
              AND (:status IS NULL OR s.status = :status)
            """)
    Page<Student> search(
            @Param("q") String q,
            @Param("departmentId") Long departmentId,
            @Param("semester") Integer semester,
            @Param("batchYear") Integer batchYear,
            @Param("status") String status,
            Pageable pageable
    );

    @Query("SELECT COALESCE(s.departmentName, 'Unassigned'), COUNT(s) FROM Student s GROUP BY s.departmentName")
    List<Object[]> countByDepartment();

    long countByStatus(String status);
}

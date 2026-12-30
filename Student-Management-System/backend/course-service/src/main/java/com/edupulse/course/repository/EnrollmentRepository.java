package com.edupulse.course.repository;

import com.edupulse.course.model.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    List<Enrollment> findByStudentId(Long studentId);
    List<Enrollment> findByCourse_Id(Long courseId);
    boolean existsByStudentIdAndCourse_IdAndSemester_Id(Long studentId, Long courseId, Long semesterId);
    long countByCourse_IdAndStatus(Long courseId, String status);

    @Query("SELECT e.course.title, COUNT(e) FROM Enrollment e WHERE e.status = 'ENROLLED' GROUP BY e.course.title")
    List<Object[]> countByCourse();
}

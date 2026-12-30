package com.edupulse.faculty.repository;

import com.edupulse.faculty.model.FacultyCourseAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FacultyCourseAssignmentRepository extends JpaRepository<FacultyCourseAssignment, Long> {
    List<FacultyCourseAssignment> findByFacultyId(Long facultyId);
    List<FacultyCourseAssignment> findByCourseId(Long courseId);
    boolean existsByFacultyIdAndCourseId(Long facultyId, Long courseId);
    boolean existsByFacultyIdAndCourseIdAndSection(Long facultyId, Long courseId, String section);
}

package com.edupulse.result.repository;

import com.edupulse.result.model.AcademicIntervention;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AcademicInterventionRepository extends JpaRepository<AcademicIntervention, Long> {
    List<AcademicIntervention> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<AcademicIntervention> findByFacultyIdOrderByCreatedAtDesc(Long facultyId);
    List<AcademicIntervention> findAllByOrderByCreatedAtDesc();
}

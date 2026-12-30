package com.edupulse.result.repository;

import com.edupulse.result.model.Examination;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ExaminationRepository extends JpaRepository<Examination, Long> {
    List<Examination> findByCourseId(Long courseId);
    List<Examination> findBySemesterId(Long semesterId);
}

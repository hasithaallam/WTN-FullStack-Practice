package com.edupulse.result.repository;

import com.edupulse.result.model.SemesterResult;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SemesterResultRepository extends JpaRepository<SemesterResult, Long> {
    List<SemesterResult> findByStudentId(Long studentId);
    List<SemesterResult> findByStudentIdAndPublishedTrue(Long studentId);
    Optional<SemesterResult> findByStudentIdAndSemesterId(Long studentId, Long semesterId);
}

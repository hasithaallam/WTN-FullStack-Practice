package com.edupulse.result.repository;

import com.edupulse.result.model.MarksEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MarksEntryRepository extends JpaRepository<MarksEntry, Long> {
    List<MarksEntry> findByStudentId(Long studentId);
    List<MarksEntry> findByStudentIdAndPublishedTrue(Long studentId);
    List<MarksEntry> findByExamination_Id(Long examId);
    List<MarksEntry> findByCourseId(Long courseId);
    Optional<MarksEntry> findByExamination_IdAndStudentId(Long examId, Long studentId);
}

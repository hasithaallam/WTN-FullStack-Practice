package com.edupulse.course.repository;

import com.edupulse.course.model.Semester;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SemesterRepository extends JpaRepository<Semester, Long> {
    boolean existsByNameIgnoreCase(String name);
}

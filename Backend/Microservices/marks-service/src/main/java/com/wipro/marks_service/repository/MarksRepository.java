package com.wipro.marks_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.wipro.marks_service.model.Marks;

@Repository
public interface MarksRepository extends JpaRepository<Marks, Long> {
}
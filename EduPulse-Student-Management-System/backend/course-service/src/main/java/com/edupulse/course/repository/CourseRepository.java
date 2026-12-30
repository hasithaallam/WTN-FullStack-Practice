package com.edupulse.course.repository;

import com.edupulse.course.model.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    boolean existsByCodeIgnoreCase(String code);
    List<Course> findByDepartment_Id(Long departmentId);
    List<Course> findBySemester_Id(Long semesterId);
    List<Course> findByFacultyId(Long facultyId);
}

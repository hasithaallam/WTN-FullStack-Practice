package com.edupulse.attendance.repository;

import com.edupulse.attendance.model.AttendanceRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<AttendanceRecord, Long> {
    List<AttendanceRecord> findByStudentIdOrderByAttendanceDateDesc(Long studentId);
    List<AttendanceRecord> findByCourseIdOrderByAttendanceDateDesc(Long courseId);
    List<AttendanceRecord> findByCourseIdAndAttendanceDate(Long courseId, LocalDate date);
    List<AttendanceRecord> findByStudentIdAndCourseId(Long studentId, Long courseId);
    Optional<AttendanceRecord> findByStudentIdAndCourseIdAndAttendanceDate(Long studentId, Long courseId, LocalDate date);
}

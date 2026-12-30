package com.edupulse.attendance.service;

import com.edupulse.attendance.model.AttendanceRecord;
import com.edupulse.attendance.repository.AttendanceRepository;
import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.util.JsonUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AttendanceService {
    private static final Logger log = LoggerFactory.getLogger(AttendanceService.class);

    private final AttendanceRepository repo;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final boolean kafkaEnabled;
    private final double lowThreshold;

    public AttendanceService(AttendanceRepository repo,
                             KafkaTemplate<String, String> kafkaTemplate,
                             @Value("${edupulse.kafka.enabled:true}") boolean kafkaEnabled,
                             @Value("${edupulse.attendance.low-threshold:75.0}") double lowThreshold) {
        this.repo = repo;
        this.kafkaTemplate = kafkaTemplate;
        this.kafkaEnabled = kafkaEnabled;
        this.lowThreshold = lowThreshold;
    }

    public record AttendanceItem(Long studentId, String studentRollNumber, String studentName,
                                 String status, String remarks) {}
    public record MarkAttendanceRequest(Long courseId, String courseCode, String courseTitle,
                                        Long facultyId, LocalDate attendanceDate, List<AttendanceItem> records) {}
    public record AttendanceStats(Long studentId, String studentRollNumber, String studentName,
                                  Long courseId, String courseCode, String courseTitle,
                                  long totalClasses, long presentCount, long lateCount, long absentCount,
                                  double percentage, boolean belowThreshold) {}

    @Transactional
    public List<AttendanceRecord> markBulk(MarkAttendanceRequest req) {
        List<AttendanceRecord> saved = new ArrayList<>();
        for (AttendanceItem item : req.records()) {
            String normalizedStatus = normalizeStatus(item.status());
            AttendanceRecord rec = repo
                    .findByStudentIdAndCourseIdAndAttendanceDate(item.studentId(), req.courseId(), req.attendanceDate())
                    .orElseGet(AttendanceRecord::new);
            rec.setStudentId(item.studentId());
            rec.setStudentRollNumber(item.studentRollNumber());
            rec.setStudentName(item.studentName());
            rec.setCourseId(req.courseId());
            rec.setCourseCode(req.courseCode());
            rec.setCourseTitle(req.courseTitle());
            rec.setFacultyId(req.facultyId());
            rec.setAttendanceDate(req.attendanceDate());
            rec.setStatus(normalizedStatus);
            rec.setRemarks(item.remarks());
            AttendanceRecord persisted = repo.save(rec);
            saved.add(persisted);

            AttendanceStats stats = calculateStats(item.studentId(), req.courseId());
            publishAttendanceUpdated(stats, req.attendanceDate(), normalizedStatus);
            if (stats.totalClasses() >= 2 && stats.belowThreshold()) {
                publishLowAttendanceAlert(stats);
            }
        }
        return saved;
    }

    public AttendanceStats calculateStats(Long studentId, Long courseId) {
        List<AttendanceRecord> recs = (courseId != null)
                ? repo.findByStudentIdAndCourseId(studentId, courseId)
                : repo.findByStudentIdOrderByAttendanceDateDesc(studentId);
        return buildStats(studentId, courseId, recs);
    }

    public List<AttendanceStats> studentCourseBreakdown(Long studentId) {
        List<AttendanceRecord> all = repo.findByStudentIdOrderByAttendanceDateDesc(studentId);
        return all.stream()
                .collect(Collectors.groupingBy(AttendanceRecord::getCourseId))
                .entrySet().stream()
                .map(e -> buildStats(studentId, e.getKey(), e.getValue()))
                .toList();
    }

    public List<AttendanceStats> courseStudentReport(Long courseId) {
        List<AttendanceRecord> all = repo.findByCourseIdOrderByAttendanceDateDesc(courseId);
        return all.stream()
                .collect(Collectors.groupingBy(AttendanceRecord::getStudentId))
                .entrySet().stream()
                .map(e -> buildStats(e.getKey(), courseId, e.getValue()))
                .sorted(Comparator.comparingDouble(AttendanceStats::percentage))
                .toList();
    }

    public Map<String, Object> institutionalSummary() {
        List<AttendanceRecord> all = repo.findAll();
        long total = all.size();
        long attended = all.stream().filter(r -> !"ABSENT".equalsIgnoreCase(r.getStatus())).count();
        double avg = total == 0 ? 0.0 : round((attended * 100.0) / total);

        Map<Long, List<AttendanceRecord>> byStudent = all.stream().collect(Collectors.groupingBy(AttendanceRecord::getStudentId));
        long lowCount = 0;
        List<AttendanceStats> studentStats = new ArrayList<>();
        for (var entry : byStudent.entrySet()) {
            AttendanceStats st = buildStats(entry.getKey(), null, entry.getValue());
            if (st.belowThreshold()) lowCount++;
            studentStats.add(st);
        }

        Map<String, Double> courseAverages = new LinkedHashMap<>();
        all.stream().collect(Collectors.groupingBy(r -> r.getCourseCode() != null ? r.getCourseCode() : ("C-" + r.getCourseId())))
                .forEach((code, recs) -> {
                    long att = recs.stream().filter(r -> !"ABSENT".equalsIgnoreCase(r.getStatus())).count();
                    courseAverages.put(code, recs.isEmpty() ? 0.0 : round((att * 100.0) / recs.size()));
                });

        return Map.of(
                "totalRecords", total,
                "averageAttendance", avg,
                "lowAttendanceStudents", lowCount,
                "threshold", lowThreshold,
                "courseAverages", courseAverages,
                "studentSummaries", studentStats
        );
    }

    private AttendanceStats buildStats(Long studentId, Long courseId, List<AttendanceRecord> recs) {
        long total = recs.size();
        long present = recs.stream().filter(r -> "PRESENT".equalsIgnoreCase(r.getStatus())).count();
        long late = recs.stream().filter(r -> "LATE".equalsIgnoreCase(r.getStatus())).count();
        long absent = recs.stream().filter(r -> "ABSENT".equalsIgnoreCase(r.getStatus())).count();
        double pct = total == 0 ? 0.0 : round(((present + late) * 100.0) / total);
        AttendanceRecord sample = recs.isEmpty() ? null : recs.get(0);
        return new AttendanceStats(
                studentId,
                sample != null ? sample.getStudentRollNumber() : null,
                sample != null ? sample.getStudentName() : null,
                courseId,
                sample != null && courseId != null ? sample.getCourseCode() : null,
                sample != null && courseId != null ? sample.getCourseTitle() : null,
                total, present, late, absent, pct, total > 0 && pct < lowThreshold
        );
    }

    private String normalizeStatus(String status) {
        String s = status == null ? "" : status.trim().toUpperCase();
        if (!s.equals("PRESENT") && !s.equals("ABSENT") && !s.equals("LATE")) {
            throw new IllegalArgumentException("Attendance status must be PRESENT, ABSENT, or LATE");
        }
        return s;
    }

    private double round(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private void publishAttendanceUpdated(AttendanceStats stats, LocalDate date, String status) {
        if (!kafkaEnabled) return;
        NotificationEvent event = NotificationEvent.create(
                EventTopics.ATTENDANCE_UPDATED,
                null,
                "STUDENT",
                "Attendance Updated: " + (stats.courseCode() != null ? stats.courseCode() : "Course"),
                (stats.studentName() != null ? stats.studentName() : "Student #" + stats.studentId())
                        + " marked " + status + " on " + date + " (current: " + stats.percentage() + "%).",
                "ATTENDANCE_UPDATE",
                "/student/attendance"
        );
        try {
            kafkaTemplate.send(event.topic(), event.eventId(), JsonUtil.toJson(event));
            log.info("Published attendance updated Kafka event for student {} course {}", stats.studentId(), stats.courseId());
        } catch (Exception ex) {
            log.warn("Kafka unavailable; skipped attendance updated event: {}", ex.getMessage());
        }
    }

    private void publishLowAttendanceAlert(AttendanceStats stats) {
        if (!kafkaEnabled) return;
        NotificationEvent event = NotificationEvent.create(
                EventTopics.ATTENDANCE_LOW,
                null,
                "STUDENT",
                "Low Attendance Alert: " + (stats.courseCode() != null ? stats.courseCode() : "Course"),
                (stats.studentName() != null ? stats.studentName() : "Student #" + stats.studentId())
                        + " attendance dropped to " + stats.percentage() + "% (below " + lowThreshold + "% threshold).",
                "ATTENDANCE_ALERT",
                "/student/attendance"
        );
        try {
            kafkaTemplate.send(event.topic(), event.eventId(), JsonUtil.toJson(event));
            log.info("Published low attendance Kafka event for student {} course {}", stats.studentId(), stats.courseId());
        } catch (Exception ex) {
            log.warn("Kafka unavailable; skipped low attendance alert: {}", ex.getMessage());
        }
    }
}

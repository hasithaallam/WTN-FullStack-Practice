package com.edupulse.attendance.service;

import com.edupulse.attendance.model.AttendanceRecord;
import com.edupulse.attendance.repository.AttendanceRepository;
import org.junit.jupiter.api.Test;
import org.springframework.kafka.core.KafkaTemplate;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AttendanceServiceTest {

    @SuppressWarnings("unchecked")
    @Test
    void markBulk_calculatesLowAttendanceAndPublishesKafkaEvent() {
        AttendanceRepository repo = mock(AttendanceRepository.class);
        KafkaTemplate<String, String> kafka = mock(KafkaTemplate.class);
        AttendanceService svc = new AttendanceService(repo, kafka, true, 75.0);

        AttendanceRecord r1 = new AttendanceRecord();
        r1.setStudentId(3L); r1.setStudentName("Priya"); r1.setCourseId(1L); r1.setCourseCode("CS501"); r1.setStatus("ABSENT");
        AttendanceRecord r2 = new AttendanceRecord();
        r2.setStudentId(3L); r2.setStudentName("Priya"); r2.setCourseId(1L); r2.setCourseCode("CS501"); r2.setStatus("ABSENT");

        when(repo.findByStudentIdAndCourseIdAndAttendanceDate(anyLong(), anyLong(), any())).thenReturn(Optional.empty());
        when(repo.save(any(AttendanceRecord.class))).thenAnswer(i -> i.getArgument(0));
        when(repo.findByStudentIdAndCourseId(3L, 1L)).thenReturn(List.of(r1, r2));

        var req = new AttendanceService.MarkAttendanceRequest(1L, "CS501", "Full Stack", 1L, LocalDate.now(),
                List.of(new AttendanceService.AttendanceItem(3L, "CS2024003", "Priya", "ABSENT", "Unexcused")));

        var saved = svc.markBulk(req);
        assertEquals(1, saved.size());
        verify(kafka, times(1)).send(eq("edupulse.attendance.updated"), anyString(), anyString());
        verify(kafka, times(1)).send(eq("edupulse.attendance.low"), anyString(), anyString());
    }

    @SuppressWarnings("unchecked")
    @Test
    void calculateStats_countsPresentAndLateAsAttended() {
        AttendanceRepository repo = mock(AttendanceRepository.class);
        AttendanceService svc = new AttendanceService(repo, mock(KafkaTemplate.class), false, 75.0);
        AttendanceRecord p = new AttendanceRecord(); p.setStatus("PRESENT");
        AttendanceRecord l = new AttendanceRecord(); l.setStatus("LATE");
        AttendanceRecord a = new AttendanceRecord(); a.setStatus("ABSENT");
        AttendanceRecord p2 = new AttendanceRecord(); p2.setStatus("PRESENT");
        when(repo.findByStudentIdAndCourseId(1L, 1L)).thenReturn(List.of(p, l, a, p2));

        var stats = svc.calculateStats(1L, 1L);
        assertEquals(4, stats.totalClasses());
        assertEquals(75.0, stats.percentage());
        assertFalse(stats.belowThreshold());
    }
}

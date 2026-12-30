package com.edupulse.result.config;

import com.edupulse.result.model.*;
import com.edupulse.result.repository.*;
import com.edupulse.result.service.ResultService;
import com.edupulse.result.service.ResultService.MarksRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

@Component
public class ResultDataSeeder implements CommandLineRunner {
    private final ExaminationRepository examRepo;
    private final AcademicInterventionRepository interventionRepo;
    private final ResultService service;
    private final boolean seedEnabled;

    public ResultDataSeeder(ExaminationRepository examRepo,
                            AcademicInterventionRepository interventionRepo,
                            ResultService service,
                            @Value("${edupulse.seed.enabled:true}") boolean seedEnabled) {
        this.examRepo = examRepo;
        this.interventionRepo = interventionRepo;
        this.service = service;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled || examRepo.count() > 0) return;

        Examination e1 = exam("End Semester – Full Stack Web Development", "FINAL", 1L, "CS501", "Full Stack Web Development", 1L, "Semester 5 (2026-27)");
        Examination e2 = exam("End Semester – Microservices Architecture", "FINAL", 2L, "CS502", "Microservices Architecture", 1L, "Semester 5 (2026-27)");
        Examination e3 = exam("End Semester – Database Management Systems", "FINAL", 3L, "CS503", "Database Management Systems", 1L, "Semester 5 (2026-27)");
        Examination e4 = exam("End Semester – Applied Machine Learning", "FINAL", 4L, "AI501", "Applied Machine Learning", 1L, "Semester 5 (2026-27)");

        // Student 1 (Hasitha) - High performer (LOW risk)
        mark(e1, 1L, "CS2024001", "Hasitha Allam", 1L, "CSE", 36, 53);
        mark(e2, 1L, "CS2024001", "Hasitha Allam", 1L, "CSE", 37, 51);
        mark(e3, 1L, "CS2024001", "Hasitha Allam", 1L, "CSE", 35, 50);

        // Student 2 (Arjun) - Moderate (MEDIUM risk)
        mark(e1, 2L, "CS2024002", "Arjun Reddy", 1L, "CSE", 26, 30);
        mark(e2, 2L, "CS2024002", "Arjun Reddy", 1L, "CSE", 24, 28);

        // Student 3 (Priya) - Struggling (HIGH risk)
        mark(e1, 3L, "CS2024003", "Priya Verma", 1L, "CSE", 16, 18);
        mark(e2, 3L, "CS2024003", "Priya Verma", 1L, "CSE", 14, 17);

        // Student 4 (Karthik) - Good (LOW risk)
        mark(e1, 4L, "EC2024004", "Karthik Sai", 2L, "ECE", 32, 44);
        mark(e3, 4L, "EC2024004", "Karthik Sai", 2L, "ECE", 30, 42);

        // Student 5 (Sneha) - Top performer (LOW risk)
        mark(e4, 5L, "AI2024005", "Sneha Patel", 3L, "AIDS", 39, 55);
        mark(e3, 5L, "AI2024005", "Sneha Patel", 3L, "AIDS", 36, 52);

        // Publish results for demonstration (Kafka skipped silently if broker not yet started)
        service.publishExamResults(e1.getId());
        service.publishExamResults(e2.getId());
        service.publishExamResults(e3.getId());
        service.publishExamResults(e4.getId());

        if (interventionRepo.count() == 0) {
            AcademicIntervention iv = new AcademicIntervention();
            iv.setStudentId(3L);
            iv.setStudentRollNumber("CS2024003");
            iv.setStudentName("Priya Verma");
            iv.setCourseId(1L);
            iv.setCourseTitle("Full Stack Web Development");
            iv.setFacultyId(1L);
            iv.setFacultyName("Prof. Rajesh Sharma");
            iv.setRiskLevel("HIGH");
            iv.setReasonSummary("Critically low attendance (50%) and failed CS501 & CS502.");
            iv.setActionPlan("Weekly 1-on-1 lab mentoring, attendance recovery check-in every Friday, and remedial assignments.");
            iv.setFollowUpNotes("Initial counselling completed; student agreed to attend all morning labs.");
            iv.setBaselineAttendance(new BigDecimal("50.00"));
            iv.setBaselinePercentage(new BigDecimal("32.50"));
            iv.setCurrentAttendance(new BigDecimal("55.00"));
            iv.setCurrentPercentage(new BigDecimal("38.00"));
            iv.setStatus("IN_PROGRESS");
            iv.setTargetDate(LocalDate.now().plusWeeks(3));
            interventionRepo.save(iv);
        }
    }

    private Examination exam(String name, String type, Long cid, String code, String title, Long sid, String sname) {
        Examination e = new Examination();
        e.setName(name); e.setExamType(type); e.setCourseId(cid); e.setCourseCode(code); e.setCourseTitle(title);
        e.setSemesterId(sid); e.setSemesterName(sname); e.setExamDate(LocalDate.now().minusDays(5));
        e.setInternalMaxMarks(new BigDecimal("40.00")); e.setExternalMaxMarks(new BigDecimal("60.00"));
        e.setPassPercentage(new BigDecimal("40.00")); e.setPublished(false);
        return examRepo.save(e);
    }

    private void mark(Examination e, Long sid, String roll, String name, Long deptId, String deptName, int internal, int external) {
        service.saveMarks(new MarksRequest(
                e.getId(), sid, roll, name, deptId, deptName,
                BigDecimal.valueOf(internal), BigDecimal.valueOf(external), 1L, "Evaluated"
        ));
    }
}

package com.edupulse.result.service;

import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.util.JsonUtil;
import com.edupulse.result.model.*;
import com.edupulse.result.repository.*;
import com.edupulse.result.risk.AcademicRiskEvaluator;
import com.edupulse.result.risk.AcademicRiskEvaluator.RiskAssessment;
import com.edupulse.result.risk.AcademicRiskEvaluator.RiskInput;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ResultService {
    private static final Logger log = LoggerFactory.getLogger(ResultService.class);

    private final ExaminationRepository examRepo;
    private final MarksEntryRepository marksRepo;
    private final SemesterResultRepository semResultRepo;
    private final AcademicInterventionRepository interventionRepo;
    private final AcademicRiskEvaluator riskEvaluator;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final boolean kafkaEnabled;
    private final String attendanceUrl;
    private final RestClient restClient;

    public ResultService(ExaminationRepository examRepo, MarksEntryRepository marksRepo,
                         SemesterResultRepository semResultRepo, AcademicInterventionRepository interventionRepo,
                         AcademicRiskEvaluator riskEvaluator, KafkaTemplate<String, String> kafkaTemplate,
                         @Value("${edupulse.kafka.enabled:true}") boolean kafkaEnabled,
                         @Value("${edupulse.services.attendance-url:http://localhost:8085}") String attendanceUrl) {
        this.examRepo = examRepo;
        this.marksRepo = marksRepo;
        this.semResultRepo = semResultRepo;
        this.interventionRepo = interventionRepo;
        this.riskEvaluator = riskEvaluator;
        this.kafkaTemplate = kafkaTemplate;
        this.kafkaEnabled = kafkaEnabled;
        this.attendanceUrl = attendanceUrl;
        SimpleClientHttpRequestFactory rf = new SimpleClientHttpRequestFactory();
        rf.setConnectTimeout(2000);
        rf.setReadTimeout(3000);
        this.restClient = RestClient.builder().requestFactory(rf).build();
    }

    public record MarksRequest(
            Long examinationId,
            Long studentId,
            String studentRollNumber,
            String studentName,
            Long departmentId,
            String departmentName,
            BigDecimal internalMarks,
            BigDecimal externalMarks,
            Long enteredByFacultyId,
            String remarks
    ) {}

    public record GradeOutcome(BigDecimal total, BigDecimal maxTotal, BigDecimal percentage,
                               String grade, BigDecimal gradePoint, String passStatus) {}

    public GradeOutcome computeGrade(BigDecimal internal, BigDecimal external,
                                     BigDecimal internalMax, BigDecimal externalMax,
                                     BigDecimal passPct) {
        if (internal.compareTo(BigDecimal.ZERO) < 0 || internal.compareTo(internalMax) > 0) {
            throw new IllegalArgumentException("Internal marks must be between 0 and " + internalMax);
        }
        if (external.compareTo(BigDecimal.ZERO) < 0 || external.compareTo(externalMax) > 0) {
            throw new IllegalArgumentException("External marks must be between 0 and " + externalMax);
        }
        BigDecimal total = internal.add(external).setScale(2, RoundingMode.HALF_UP);
        BigDecimal maxTotal = internalMax.add(externalMax).setScale(2, RoundingMode.HALF_UP);
        BigDecimal pct = maxTotal.compareTo(BigDecimal.ZERO) == 0
                ? BigDecimal.ZERO
                : total.multiply(new BigDecimal("100")).divide(maxTotal, 2, RoundingMode.HALF_UP);

        double p = pct.doubleValue();
        String grade;
        double gp;
        if (p >= 90) { grade = "O"; gp = 10.0; }
        else if (p >= 80) { grade = "A+"; gp = 9.0; }
        else if (p >= 70) { grade = "A"; gp = 8.0; }
        else if (p >= 60) { grade = "B+"; gp = 7.0; }
        else if (p >= 50) { grade = "B"; gp = 6.0; }
        else if (p >= 45) { grade = "C"; gp = 5.0; }
        else if (p >= passPct.doubleValue()) { grade = "P"; gp = 4.0; }
        else { grade = "F"; gp = 0.0; }

        String status = p >= passPct.doubleValue() ? "PASS" : "FAIL";
        return new GradeOutcome(total, maxTotal, pct, grade, BigDecimal.valueOf(gp).setScale(1, RoundingMode.HALF_UP), status);
    }

    @Transactional
    public MarksEntry saveMarks(MarksRequest req) {
        Examination exam = examRepo.findById(req.examinationId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Examination not found"));

        GradeOutcome out = computeGrade(req.internalMarks(), req.externalMarks(),
                exam.getInternalMaxMarks(), exam.getExternalMaxMarks(), exam.getPassPercentage());

        MarksEntry entry = marksRepo.findByExamination_IdAndStudentId(exam.getId(), req.studentId())
                .orElseGet(MarksEntry::new);
        entry.setExamination(exam);
        entry.setStudentId(req.studentId());
        entry.setStudentRollNumber(req.studentRollNumber());
        entry.setStudentName(req.studentName());
        entry.setCourseId(exam.getCourseId());
        entry.setCourseCode(exam.getCourseCode());
        entry.setCourseTitle(exam.getCourseTitle());
        entry.setDepartmentId(req.departmentId());
        entry.setDepartmentName(req.departmentName());
        entry.setSemesterId(exam.getSemesterId());
        entry.setInternalMarks(req.internalMarks());
        entry.setExternalMarks(req.externalMarks());
        entry.setInternalMax(exam.getInternalMaxMarks());
        entry.setExternalMax(exam.getExternalMaxMarks());
        entry.setTotalMarks(out.total());
        entry.setMaxTotalMarks(out.maxTotal());
        entry.setPercentage(out.percentage());
        entry.setGrade(out.grade());
        entry.setGradePoint(out.gradePoint());
        entry.setPassStatus(out.passStatus());
        entry.setEnteredByFacultyId(req.enteredByFacultyId());
        entry.setRemarks(req.remarks());

        MarksEntry saved = marksRepo.save(entry);
        recomputeSemesterResult(req.studentId(), exam.getSemesterId(), exam.getSemesterName(),
                req.studentRollNumber(), req.studentName(), entry.isPublished());
        return saved;
    }

    @Transactional
    public Examination publishExamResults(Long examId) {
        Examination exam = examRepo.findById(examId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Examination not found"));
        exam.setPublished(true);
        examRepo.save(exam);

        List<MarksEntry> entries = marksRepo.findByExamination_Id(examId);
        for (MarksEntry m : entries) {
            m.setPublished(true);
            marksRepo.save(m);
            recomputeSemesterResult(m.getStudentId(), exam.getSemesterId(), exam.getSemesterName(),
                    m.getStudentRollNumber(), m.getStudentName(), true);
        }

        publishEvent(NotificationEvent.create(
                EventTopics.MARKS_PUBLISHED, null, "STUDENT",
                "Marks Published: " + (exam.getCourseCode() != null ? exam.getCourseCode() : exam.getName()),
                exam.getName() + " marks have been published. View your updated scorecard.",
                "MARKS", "/student/marks"
        ));
        publishEvent(NotificationEvent.create(
                EventTopics.RESULT_ANNOUNCED, null, "STUDENT",
                "Examination Results Announced",
                "Results for " + exam.getSemesterName() + " (" + exam.getCourseTitle() + ") are now available.",
                "RESULT", "/student/results"
        ));
        return exam;
    }

    private void recomputeSemesterResult(Long studentId, Long semesterId, String semesterName,
                                         String roll, String name, boolean publish) {
        List<MarksEntry> all = marksRepo.findByStudentId(studentId).stream()
                .filter(m -> Objects.equals(m.getSemesterId(), semesterId))
                .toList();
        if (all.isEmpty()) return;

        int total = all.size();
        int passed = (int) all.stream().filter(m -> "PASS".equalsIgnoreCase(m.getPassStatus())).count();
        int failed = total - passed;
        double avgPct = all.stream().mapToDouble(m -> m.getPercentage().doubleValue()).average().orElse(0.0);
        double avgGp = all.stream().mapToDouble(m -> m.getGradePoint().doubleValue()).average().orElse(0.0);

        SemesterResult sr = semResultRepo.findByStudentIdAndSemesterId(studentId, semesterId)
                .orElseGet(SemesterResult::new);
        sr.setStudentId(studentId);
        sr.setStudentRollNumber(roll);
        sr.setStudentName(name);
        sr.setSemesterId(semesterId);
        sr.setSemesterName(semesterName);
        sr.setTotalCourses(total);
        sr.setPassedCourses(passed);
        sr.setFailedCourses(failed);
        sr.setOverallPercentage(BigDecimal.valueOf(avgPct).setScale(2, RoundingMode.HALF_UP));
        sr.setSgpa(BigDecimal.valueOf(avgGp).setScale(2, RoundingMode.HALF_UP));
        sr.setResultStatus(failed == 0 ? "PASS" : "FAIL");
        if (publish) {
            sr.setPublished(true);
            sr.setPublishedAt(Instant.now());
        }
        semResultRepo.save(sr);
    }

    public RiskAssessment evaluateStudentRisk(Long studentId, String fullName, String authHeader) {
        if (studentId == null) {
            return new RiskAssessment(null, null, fullName, "LOW", 0,
                    "RULE_BASED_V1", 0, 0, 0,
                    List.of("Student profile is not linked yet — risk analysis will appear once your profile is linked."),
                    "Sign in again once StudentService is online or ask Admin to link your profile.");
        }
        List<MarksEntry> ms = marksRepo.findByStudentIdAndPublishedTrue(studentId);
        double att = fetchMyAttendancePercentage(authHeader);
        if (ms.isEmpty() && att <= 0.0) {
            return new RiskAssessment(studentId, null, fullName, "LOW", 0,
                    "RULE_BASED_V1", 0, 0, 0,
                    List.of("Insufficient published records yet for risk analysis"),
                    "Keep attending classes and complete your upcoming assessments.");
        }
        String roll = ms.isEmpty() ? null : ms.get(0).getStudentRollNumber();
        String name = ms.isEmpty() ? fullName : ms.get(0).getStudentName();
        double avgPct = ms.stream().mapToDouble(m -> m.getPercentage().doubleValue()).average().orElse(0.0);
        double intPct = ms.stream().mapToDouble(m -> pct(m.getInternalMarks(), m.getInternalMax())).average().orElse(0.0);
        double extPct = ms.stream().mapToDouble(m -> pct(m.getExternalMarks(), m.getExternalMax())).average().orElse(0.0);
        int failed = (int) ms.stream().filter(m -> "FAIL".equalsIgnoreCase(m.getPassStatus())).count();
        return riskEvaluator.evaluate(new RiskInput(studentId, roll, name, att, round(avgPct), round(intPct), round(extPct), failed, ms.size()));
    }

    @SuppressWarnings("unchecked")
    private double fetchMyAttendancePercentage(String authHeader) {
        try {
            var reqSpec = restClient.get().uri(attendanceUrl + "/api/attendance/me");
            if (authHeader != null && !authHeader.isBlank()) {
                reqSpec = reqSpec.header("Authorization", authHeader);
            }
            Map<String, Object> body = reqSpec.retrieve().body(Map.class);
            if (body != null && body.get("overall") instanceof Map<?, ?> overall && overall.get("percentage") instanceof Number num) {
                return num.doubleValue();
            }
        } catch (Exception ex) {
            log.debug("Attendance service unreachable during student risk evaluation: {}", ex.getMessage());
        }
        return 0.0;
    }

    public List<RiskAssessment> evaluateAllStudentsRisk(String authHeader) {
        Map<Long, Double> attendanceMap = fetchAttendanceMap(authHeader);
        List<MarksEntry> allMarks = marksRepo.findAll();
        Map<Long, List<MarksEntry>> byStudent = allMarks.stream()
                .collect(Collectors.groupingBy(MarksEntry::getStudentId));

        Set<Long> studentIds = new LinkedHashSet<>(byStudent.keySet());
        studentIds.addAll(attendanceMap.keySet());

        List<RiskAssessment> out = new ArrayList<>();
        for (Long sid : studentIds) {
            List<MarksEntry> ms = byStudent.getOrDefault(sid, List.of());
            String roll = ms.isEmpty() ? null : ms.get(0).getStudentRollNumber();
            String name = ms.isEmpty() ? ("Student #" + sid) : ms.get(0).getStudentName();
            double avgPct = ms.stream().mapToDouble(m -> m.getPercentage().doubleValue()).average().orElse(0.0);
            double intPct = ms.stream().mapToDouble(m -> pct(m.getInternalMarks(), m.getInternalMax())).average().orElse(0.0);
            double extPct = ms.stream().mapToDouble(m -> pct(m.getExternalMarks(), m.getExternalMax())).average().orElse(0.0);
            int failed = (int) ms.stream().filter(m -> "FAIL".equalsIgnoreCase(m.getPassStatus())).count();
            double att = attendanceMap.getOrDefault(sid, defaultAttendanceFallback(sid));

            out.add(riskEvaluator.evaluate(new RiskInput(sid, roll, name, att, round(avgPct), round(intPct), round(extPct), failed, ms.size())));
        }
        out.sort(Comparator.comparingInt(RiskAssessment::riskScore).reversed());
        return out;
    }

    public Map<String, Object> institutionalAnalytics(String authHeader) {
        List<MarksEntry> all = marksRepo.findAll();
        long totalEntries = all.size();
        long passed = all.stream().filter(m -> "PASS".equalsIgnoreCase(m.getPassStatus())).count();
        double passRate = totalEntries == 0 ? 0.0 : round((passed * 100.0) / totalEntries);
        double avgScore = all.stream().mapToDouble(m -> m.getPercentage().doubleValue()).average().orElse(0.0);

        List<Map<String, Object>> coursePerf = new ArrayList<>();
        all.stream().collect(Collectors.groupingBy(m -> m.getCourseCode() != null ? m.getCourseCode() : ("C-" + m.getCourseId())))
                .forEach((code, list) -> {
                    double avgInt = list.stream().mapToDouble(m -> pct(m.getInternalMarks(), m.getInternalMax())).average().orElse(0.0);
                    double avgExt = list.stream().mapToDouble(m -> pct(m.getExternalMarks(), m.getExternalMax())).average().orElse(0.0);
                    double avgTot = list.stream().mapToDouble(m -> m.getPercentage().doubleValue()).average().orElse(0.0);
                    long pCount = list.stream().filter(m -> "PASS".equalsIgnoreCase(m.getPassStatus())).count();
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("courseCode", code);
                    row.put("courseTitle", list.get(0).getCourseTitle());
                    row.put("avgInternalPct", round(avgInt));
                    row.put("avgExternalPct", round(avgExt));
                    row.put("avgTotalPct", round(avgTot));
                    row.put("passRate", round((pCount * 100.0) / list.size()));
                    row.put("studentsCount", list.size());
                    coursePerf.add(row);
                });

        List<RiskAssessment> risks = evaluateAllStudentsRisk(authHeader);
        long highRisk = risks.stream().filter(r -> "HIGH".equals(r.riskLevel())).count();
        long medRisk = risks.stream().filter(r -> "MEDIUM".equals(r.riskLevel())).count();
        long lowRisk = risks.stream().filter(r -> "LOW".equals(r.riskLevel())).count();

        Map<String, Long> gradeDist = new LinkedHashMap<>();
        List.of("O", "A+", "A", "B+", "B", "C", "P", "F").forEach(g -> gradeDist.put(g, 0L));
        all.forEach(m -> gradeDist.put(m.getGrade(), gradeDist.getOrDefault(m.getGrade(), 0L) + 1));

        List<Map<String, Object>> attVsMarks = risks.stream().map(r -> {
            Map<String, Object> pt = new LinkedHashMap<>();
            pt.put("studentName", r.studentName());
            pt.put("attendance", r.averageAttendance());
            pt.put("marks", r.averagePercentage());
            pt.put("riskLevel", r.riskLevel());
            return pt;
        }).toList();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("totalMarksEntries", totalEntries);
        summary.put("averagePercentage", round(avgScore));
        summary.put("passPercentage", passRate);
        summary.put("highRiskCount", highRisk);
        summary.put("mediumRiskCount", medRisk);
        summary.put("lowRiskCount", lowRisk);
        summary.put("totalInterventions", interventionRepo.count());
        summary.put("coursePerformance", coursePerf);
        summary.put("gradeDistribution", gradeDist);
        summary.put("attendanceVsMarks", attVsMarks);
        summary.put("riskAssessments", risks);
        return summary;
    }

    @Transactional
    public AcademicIntervention createIntervention(AcademicIntervention intervention) {
        AcademicIntervention saved = interventionRepo.save(intervention);
        publishEvent(NotificationEvent.create(
                EventTopics.INTERVENTION_CREATED, null, "STUDENT",
                "Academic Support Plan Created",
                "A faculty mentoring & intervention plan (" + saved.getRiskLevel() + " risk) has been created for "
                        + (saved.getStudentName() != null ? saved.getStudentName() : "Student #" + saved.getStudentId()) + ".",
                "INTERVENTION", "/student/performance"
        ));
        return saved;
    }

    @SuppressWarnings("unchecked")
    private Map<Long, Double> fetchAttendanceMap(String authHeader) {
        Map<Long, Double> map = new HashMap<>();
        try {
            var reqSpec = restClient.get().uri(attendanceUrl + "/api/attendance/summary");
            if (authHeader != null && !authHeader.isBlank()) {
                reqSpec = reqSpec.header("Authorization", authHeader);
            }
            Map<String, Object> summary = reqSpec.retrieve().body(Map.class);
            if (summary != null && summary.get("studentSummaries") instanceof List<?> list) {
                for (Object item : list) {
                    if (item instanceof Map<?, ?> m && m.get("studentId") != null && m.get("percentage") != null) {
                        map.put(((Number) m.get("studentId")).longValue(), ((Number) m.get("percentage")).doubleValue());
                    }
                }
            }
        } catch (Exception ex) {
            log.debug("Attendance service unreachable during risk evaluation; using fallback if needed: {}", ex.getMessage());
        }
        return map;
    }

    private double defaultAttendanceFallback(Long studentId) {
        return 0.0; // Transparent: 0 means attendance service was unavailable
    }

    private double pct(BigDecimal val, BigDecimal max) {
        if (max == null || max.compareTo(BigDecimal.ZERO) == 0 || val == null) return 0.0;
        return val.multiply(new BigDecimal("100")).divide(max, 2, RoundingMode.HALF_UP).doubleValue();
    }

    private double round(double v) {
        return BigDecimal.valueOf(v).setScale(2, RoundingMode.HALF_UP).doubleValue();
    }

    private void publishEvent(NotificationEvent event) {
        if (!kafkaEnabled) return;
        try {
            kafkaTemplate.send(event.topic(), event.eventId(), JsonUtil.toJson(event));
            log.info("Published Kafka event [{}] to {}", event.eventId(), event.topic());
        } catch (Exception ex) {
            log.warn("Kafka unavailable; skipped event on {}: {}", event.topic(), ex.getMessage());
        }
    }
}

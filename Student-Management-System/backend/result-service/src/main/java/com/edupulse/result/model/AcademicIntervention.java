package com.edupulse.result.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "academic_interventions")
public class AcademicIntervention {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "student_roll_number", length = 40)
    private String studentRollNumber;

    @Column(name = "student_name", length = 160)
    private String studentName;

    @Column(name = "course_id")
    private Long courseId;

    @Column(name = "course_title", length = 160)
    private String courseTitle;

    @Column(name = "faculty_id", nullable = false)
    private Long facultyId;

    @Column(name = "faculty_name", length = 160)
    private String facultyName;

    @Column(name = "risk_level", nullable = false, length = 20)
    private String riskLevel;

    @Column(name = "reason_summary", nullable = false, length = 500)
    private String reasonSummary;

    @Column(name = "action_plan", nullable = false, length = 1000)
    private String actionPlan;

    @Column(name = "follow_up_notes", length = 1000)
    private String followUpNotes;

    @Column(name = "baseline_attendance", precision = 5, scale = 2)
    private BigDecimal baselineAttendance;

    @Column(name = "baseline_percentage", precision = 5, scale = 2)
    private BigDecimal baselinePercentage;

    @Column(name = "current_attendance", precision = 5, scale = 2)
    private BigDecimal currentAttendance;

    @Column(name = "current_percentage", precision = 5, scale = 2)
    private BigDecimal currentPercentage;

    @Column(nullable = false, length = 25)
    private String status = "OPEN";

    @Column(name = "target_date")
    private LocalDate targetDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist void onCreate() { Instant n = Instant.now(); createdAt = n; updatedAt = n; }
    @PreUpdate void onUpdate() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentRollNumber() { return studentRollNumber; }
    public void setStudentRollNumber(String studentRollNumber) { this.studentRollNumber = studentRollNumber; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public Long getCourseId() { return courseId; }
    public void setCourseId(Long courseId) { this.courseId = courseId; }
    public String getCourseTitle() { return courseTitle; }
    public void setCourseTitle(String courseTitle) { this.courseTitle = courseTitle; }
    public Long getFacultyId() { return facultyId; }
    public void setFacultyId(Long facultyId) { this.facultyId = facultyId; }
    public String getFacultyName() { return facultyName; }
    public void setFacultyName(String facultyName) { this.facultyName = facultyName; }
    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
    public String getReasonSummary() { return reasonSummary; }
    public void setReasonSummary(String reasonSummary) { this.reasonSummary = reasonSummary; }
    public String getActionPlan() { return actionPlan; }
    public void setActionPlan(String actionPlan) { this.actionPlan = actionPlan; }
    public String getFollowUpNotes() { return followUpNotes; }
    public void setFollowUpNotes(String followUpNotes) { this.followUpNotes = followUpNotes; }
    public BigDecimal getBaselineAttendance() { return baselineAttendance; }
    public void setBaselineAttendance(BigDecimal baselineAttendance) { this.baselineAttendance = baselineAttendance; }
    public BigDecimal getBaselinePercentage() { return baselinePercentage; }
    public void setBaselinePercentage(BigDecimal baselinePercentage) { this.baselinePercentage = baselinePercentage; }
    public BigDecimal getCurrentAttendance() { return currentAttendance; }
    public void setCurrentAttendance(BigDecimal currentAttendance) { this.currentAttendance = currentAttendance; }
    public BigDecimal getCurrentPercentage() { return currentPercentage; }
    public void setCurrentPercentage(BigDecimal currentPercentage) { this.currentPercentage = currentPercentage; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDate getTargetDate() { return targetDate; }
    public void setTargetDate(LocalDate targetDate) { this.targetDate = targetDate; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}

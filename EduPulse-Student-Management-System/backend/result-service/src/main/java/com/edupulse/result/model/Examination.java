package com.edupulse.result.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "examinations",
       uniqueConstraints = @UniqueConstraint(columnNames = {"course_id", "semester_id", "exam_type"}))
public class Examination {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "exam_type", nullable = false, length = 30)
    private String examType = "FINAL";

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "course_code", length = 30)
    private String courseCode;

    @Column(name = "course_title", length = 160)
    private String courseTitle;

    @Column(name = "semester_id", nullable = false)
    private Long semesterId;

    @Column(name = "semester_name", length = 60)
    private String semesterName;

    @Column(name = "exam_date")
    private LocalDate examDate;

    @Column(name = "internal_max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal internalMaxMarks = new BigDecimal("40.00");

    @Column(name = "external_max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal externalMaxMarks = new BigDecimal("60.00");

    @Column(name = "pass_percentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal passPercentage = new BigDecimal("40.00");

    @Column(nullable = false)
    private boolean published = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist void onCreate() { createdAt = Instant.now(); }

    public Long getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getExamType() { return examType; }
    public void setExamType(String examType) { this.examType = examType; }
    public Long getCourseId() { return courseId; }
    public void setCourseId(Long courseId) { this.courseId = courseId; }
    public String getCourseCode() { return courseCode; }
    public void setCourseCode(String courseCode) { this.courseCode = courseCode; }
    public String getCourseTitle() { return courseTitle; }
    public void setCourseTitle(String courseTitle) { this.courseTitle = courseTitle; }
    public Long getSemesterId() { return semesterId; }
    public void setSemesterId(Long semesterId) { this.semesterId = semesterId; }
    public String getSemesterName() { return semesterName; }
    public void setSemesterName(String semesterName) { this.semesterName = semesterName; }
    public LocalDate getExamDate() { return examDate; }
    public void setExamDate(LocalDate examDate) { this.examDate = examDate; }
    public BigDecimal getInternalMaxMarks() { return internalMaxMarks; }
    public void setInternalMaxMarks(BigDecimal internalMaxMarks) { this.internalMaxMarks = internalMaxMarks; }
    public BigDecimal getExternalMaxMarks() { return externalMaxMarks; }
    public void setExternalMaxMarks(BigDecimal externalMaxMarks) { this.externalMaxMarks = externalMaxMarks; }
    public BigDecimal getPassPercentage() { return passPercentage; }
    public void setPassPercentage(BigDecimal passPercentage) { this.passPercentage = passPercentage; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public Instant getCreatedAt() { return createdAt; }
}

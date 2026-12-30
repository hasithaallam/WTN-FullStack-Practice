package com.edupulse.result.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "semester_results",
       uniqueConstraints = @UniqueConstraint(columnNames = {"student_id", "semester_id"}))
public class SemesterResult {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "student_roll_number", length = 40)
    private String studentRollNumber;

    @Column(name = "student_name", length = 160)
    private String studentName;

    @Column(name = "semester_id", nullable = false)
    private Long semesterId;

    @Column(name = "semester_name", length = 60)
    private String semesterName;

    @Column(name = "total_courses", nullable = false)
    private int totalCourses;

    @Column(name = "passed_courses", nullable = false)
    private int passedCourses;

    @Column(name = "failed_courses", nullable = false)
    private int failedCourses;

    @Column(nullable = false, precision = 4, scale = 2)
    private BigDecimal sgpa = BigDecimal.ZERO;

    @Column(name = "overall_percentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal overallPercentage = BigDecimal.ZERO;

    @Column(name = "result_status", nullable = false, length = 20)
    private String resultStatus = "PENDING";

    @Column(nullable = false)
    private boolean published = false;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist @PreUpdate void touch() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentRollNumber() { return studentRollNumber; }
    public void setStudentRollNumber(String studentRollNumber) { this.studentRollNumber = studentRollNumber; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public Long getSemesterId() { return semesterId; }
    public void setSemesterId(Long semesterId) { this.semesterId = semesterId; }
    public String getSemesterName() { return semesterName; }
    public void setSemesterName(String semesterName) { this.semesterName = semesterName; }
    public int getTotalCourses() { return totalCourses; }
    public void setTotalCourses(int totalCourses) { this.totalCourses = totalCourses; }
    public int getPassedCourses() { return passedCourses; }
    public void setPassedCourses(int passedCourses) { this.passedCourses = passedCourses; }
    public int getFailedCourses() { return failedCourses; }
    public void setFailedCourses(int failedCourses) { this.failedCourses = failedCourses; }
    public BigDecimal getSgpa() { return sgpa; }
    public void setSgpa(BigDecimal sgpa) { this.sgpa = sgpa; }
    public BigDecimal getOverallPercentage() { return overallPercentage; }
    public void setOverallPercentage(BigDecimal overallPercentage) { this.overallPercentage = overallPercentage; }
    public String getResultStatus() { return resultStatus; }
    public void setResultStatus(String resultStatus) { this.resultStatus = resultStatus; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public Instant getPublishedAt() { return publishedAt; }
    public void setPublishedAt(Instant publishedAt) { this.publishedAt = publishedAt; }
}

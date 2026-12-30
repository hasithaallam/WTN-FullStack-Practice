package com.edupulse.result.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "marks_entries",
       uniqueConstraints = @UniqueConstraint(columnNames = {"examination_id", "student_id"}))
public class MarksEntry {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "examination_id", nullable = false)
    private Examination examination;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "student_roll_number", length = 40)
    private String studentRollNumber;

    @Column(name = "student_name", length = 160)
    private String studentName;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "course_code", length = 30)
    private String courseCode;

    @Column(name = "course_title", length = 160)
    private String courseTitle;

    @Column(name = "department_id")
    private Long departmentId;

    @Column(name = "department_name", length = 120)
    private String departmentName;

    @Column(name = "semester_id", nullable = false)
    private Long semesterId;

    @Column(name = "internal_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal internalMarks = BigDecimal.ZERO;

    @Column(name = "external_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal externalMarks = BigDecimal.ZERO;

    @Column(name = "internal_max", nullable = false, precision = 6, scale = 2)
    private BigDecimal internalMax = new BigDecimal("40.00");

    @Column(name = "external_max", nullable = false, precision = 6, scale = 2)
    private BigDecimal externalMax = new BigDecimal("60.00");

    @Column(name = "total_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal totalMarks = BigDecimal.ZERO;

    @Column(name = "max_total_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal maxTotalMarks = new BigDecimal("100.00");

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal percentage = BigDecimal.ZERO;

    @Column(nullable = false, length = 5)
    private String grade = "F";

    @Column(name = "grade_point", nullable = false, precision = 3, scale = 1)
    private BigDecimal gradePoint = BigDecimal.ZERO;

    @Column(name = "pass_status", nullable = false, length = 15)
    private String passStatus = "FAIL";

    @Column(nullable = false)
    private boolean published = false;

    @Column(name = "entered_by_faculty_id")
    private Long enteredByFacultyId;

    @Column(length = 255)
    private String remarks;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist @PreUpdate void touch() { updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public Examination getExamination() { return examination; }
    public void setExamination(Examination examination) { this.examination = examination; }
    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }
    public String getStudentRollNumber() { return studentRollNumber; }
    public void setStudentRollNumber(String studentRollNumber) { this.studentRollNumber = studentRollNumber; }
    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }
    public Long getCourseId() { return courseId; }
    public void setCourseId(Long courseId) { this.courseId = courseId; }
    public String getCourseCode() { return courseCode; }
    public void setCourseCode(String courseCode) { this.courseCode = courseCode; }
    public String getCourseTitle() { return courseTitle; }
    public void setCourseTitle(String courseTitle) { this.courseTitle = courseTitle; }
    public Long getDepartmentId() { return departmentId; }
    public void setDepartmentId(Long departmentId) { this.departmentId = departmentId; }
    public String getDepartmentName() { return departmentName; }
    public void setDepartmentName(String departmentName) { this.departmentName = departmentName; }
    public Long getSemesterId() { return semesterId; }
    public void setSemesterId(Long semesterId) { this.semesterId = semesterId; }
    public BigDecimal getInternalMarks() { return internalMarks; }
    public void setInternalMarks(BigDecimal internalMarks) { this.internalMarks = internalMarks; }
    public BigDecimal getExternalMarks() { return externalMarks; }
    public void setExternalMarks(BigDecimal externalMarks) { this.externalMarks = externalMarks; }
    public BigDecimal getInternalMax() { return internalMax; }
    public void setInternalMax(BigDecimal internalMax) { this.internalMax = internalMax; }
    public BigDecimal getExternalMax() { return externalMax; }
    public void setExternalMax(BigDecimal externalMax) { this.externalMax = externalMax; }
    public BigDecimal getTotalMarks() { return totalMarks; }
    public void setTotalMarks(BigDecimal totalMarks) { this.totalMarks = totalMarks; }
    public BigDecimal getMaxTotalMarks() { return maxTotalMarks; }
    public void setMaxTotalMarks(BigDecimal maxTotalMarks) { this.maxTotalMarks = maxTotalMarks; }
    public BigDecimal getPercentage() { return percentage; }
    public void setPercentage(BigDecimal percentage) { this.percentage = percentage; }
    public String getGrade() { return grade; }
    public void setGrade(String grade) { this.grade = grade; }
    public BigDecimal getGradePoint() { return gradePoint; }
    public void setGradePoint(BigDecimal gradePoint) { this.gradePoint = gradePoint; }
    public String getPassStatus() { return passStatus; }
    public void setPassStatus(String passStatus) { this.passStatus = passStatus; }
    public boolean isPublished() { return published; }
    public void setPublished(boolean published) { this.published = published; }
    public Long getEnteredByFacultyId() { return enteredByFacultyId; }
    public void setEnteredByFacultyId(Long enteredByFacultyId) { this.enteredByFacultyId = enteredByFacultyId; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public Instant getUpdatedAt() { return updatedAt; }
}

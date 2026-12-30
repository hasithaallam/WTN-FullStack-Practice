package com.edupulse.course.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "courses")
public class Course {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String code;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(length = 500)
    private String description;

    @Column(nullable = false)
    private Integer credits = 3;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "department_id", nullable = false)
    private Department department;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "semester_id", nullable = false)
    private Semester semester;

    @Column(name = "faculty_id")
    private Long facultyId;

    @Column(name = "faculty_name", length = 160)
    private String facultyName;

    @Column(name = "max_capacity", nullable = false)
    private Integer maxCapacity = 60;

    @Column(name = "internal_max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal internalMaxMarks = new BigDecimal("40.00");

    @Column(name = "external_max_marks", nullable = false, precision = 6, scale = 2)
    private BigDecimal externalMaxMarks = new BigDecimal("60.00");

    @Column(nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist void onCreate() { createdAt = Instant.now(); }

    public Long getId() { return id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public Integer getCredits() { return credits; }
    public void setCredits(Integer credits) { this.credits = credits; }
    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }
    public Semester getSemester() { return semester; }
    public void setSemester(Semester semester) { this.semester = semester; }
    public Long getFacultyId() { return facultyId; }
    public void setFacultyId(Long facultyId) { this.facultyId = facultyId; }
    public String getFacultyName() { return facultyName; }
    public void setFacultyName(String facultyName) { this.facultyName = facultyName; }
    public Integer getMaxCapacity() { return maxCapacity; }
    public void setMaxCapacity(Integer maxCapacity) { this.maxCapacity = maxCapacity; }
    public BigDecimal getInternalMaxMarks() { return internalMaxMarks; }
    public void setInternalMaxMarks(BigDecimal internalMaxMarks) { this.internalMaxMarks = internalMaxMarks; }
    public BigDecimal getExternalMaxMarks() { return externalMaxMarks; }
    public void setExternalMaxMarks(BigDecimal externalMaxMarks) { this.externalMaxMarks = externalMaxMarks; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public Instant getCreatedAt() { return createdAt; }
}

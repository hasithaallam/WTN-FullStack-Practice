package com.edupulse.faculty.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "faculty_course_assignments",
       uniqueConstraints = @UniqueConstraint(columnNames = {"faculty_id", "course_id", "section"}))
public class FacultyCourseAssignment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "faculty_id", nullable = false)
    private Long facultyId;

    @Column(name = "course_id", nullable = false)
    private Long courseId;

    @Column(name = "course_code", nullable = false, length = 30)
    private String courseCode;

    @Column(name = "course_title", nullable = false, length = 160)
    private String courseTitle;

    @Column(name = "semester_id")
    private Long semesterId;

    @Column(nullable = false, length = 20)
    private String section = "A";

    @Column(name = "assigned_at", nullable = false, updatable = false)
    private Instant assignedAt;

    @PrePersist void onCreate() { assignedAt = Instant.now(); }

    public Long getId() { return id; }
    public Long getFacultyId() { return facultyId; }
    public void setFacultyId(Long facultyId) { this.facultyId = facultyId; }
    public Long getCourseId() { return courseId; }
    public void setCourseId(Long courseId) { this.courseId = courseId; }
    public String getCourseCode() { return courseCode; }
    public void setCourseCode(String courseCode) { this.courseCode = courseCode; }
    public String getCourseTitle() { return courseTitle; }
    public void setCourseTitle(String courseTitle) { this.courseTitle = courseTitle; }
    public Long getSemesterId() { return semesterId; }
    public void setSemesterId(Long semesterId) { this.semesterId = semesterId; }
    public String getSection() { return section; }
    public void setSection(String section) { this.section = section; }
    public Instant getAssignedAt() { return assignedAt; }
}

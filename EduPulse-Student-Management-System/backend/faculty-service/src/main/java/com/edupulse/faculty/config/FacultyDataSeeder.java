package com.edupulse.faculty.config;

import com.edupulse.faculty.model.Faculty;
import com.edupulse.faculty.model.FacultyCourseAssignment;
import com.edupulse.faculty.repository.FacultyCourseAssignmentRepository;
import com.edupulse.faculty.repository.FacultyRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class FacultyDataSeeder implements CommandLineRunner {
    private final FacultyRepository facultyRepo;
    private final FacultyCourseAssignmentRepository assignRepo;
    private final boolean seedEnabled;

    public FacultyDataSeeder(FacultyRepository facultyRepo, FacultyCourseAssignmentRepository assignRepo,
                             @Value("${edupulse.seed.enabled:true}") boolean seedEnabled) {
        this.facultyRepo = facultyRepo;
        this.assignRepo = assignRepo;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled || facultyRepo.count() > 0) return;

        Faculty f1 = saveFaculty(2L, "FAC001", "Rajesh", "Sharma", "faculty@edupulse.edu", "Professor", "Ph.D. Computer Science", "Distributed Systems & Cloud", 1L, "Computer Science & Engineering", "CS-301");
        Faculty f2 = saveFaculty(3L, "FAC002", "Meera", "Nair", "meera.nair@edupulse.edu", "Associate Professor", "Ph.D. Data Science", "Machine Learning & DBMS", 3L, "Artificial Intelligence & Data Science", "AI-204");

        assign(f1.getId(), 1L, "CS501", "Full Stack Web Development", 1L, "A");
        assign(f1.getId(), 2L, "CS502", "Microservices Architecture", 1L, "A");
        assign(f2.getId(), 3L, "CS503", "Database Management Systems", 1L, "A");
        assign(f2.getId(), 4L, "AI501", "Applied Machine Learning", 1L, "A");
    }

    private Faculty saveFaculty(Long uid, String code, String fn, String ln, String email, String desig,
                                String qual, String spec, Long deptId, String deptName, String room) {
        Faculty f = new Faculty();
        f.setUserId(uid);
        f.setEmployeeCode(code);
        f.setFirstName(fn);
        f.setLastName(ln);
        f.setEmail(email);
        f.setPhone("+91-984800010" + uid);
        f.setDesignation(desig);
        f.setQualification(qual);
        f.setSpecialization(spec);
        f.setDepartmentId(deptId);
        f.setDepartmentName(deptName);
        f.setOfficeRoom(room);
        f.setStatus("ACTIVE");
        return facultyRepo.save(f);
    }

    private void assign(Long fid, Long cid, String code, String title, Long semId, String sec) {
        FacultyCourseAssignment a = new FacultyCourseAssignment();
        a.setFacultyId(fid);
        a.setCourseId(cid);
        a.setCourseCode(code);
        a.setCourseTitle(title);
        a.setSemesterId(semId);
        a.setSection(sec);
        assignRepo.save(a);
    }
}

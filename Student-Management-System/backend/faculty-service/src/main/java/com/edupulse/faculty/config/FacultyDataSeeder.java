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
        if (!seedEnabled) return;

        // Idempotent per-record seeding (5 fictional faculty total; preserves existing records)
        Faculty f1 = saveFaculty(2L, "FAC001", "Rajesh", "Sharma", "faculty@edupulse.edu", "Professor", "Ph.D. Computer Science", "Distributed Systems & Cloud", 1L, "Computer Science & Engineering", "CS-301");
        Faculty f2 = saveFaculty(3L, "FAC002", "Meera", "Nair", "meera.nair@edupulse.edu", "Associate Professor", "Ph.D. Data Science", "Machine Learning & DBMS", 3L, "Artificial Intelligence & Data Science", "AI-204");
        Faculty f3 = saveFaculty(null, "FAC003", "Srinivas", "Rao", "srinivas.rao@edupulse.edu", "Professor", "Ph.D. Embedded Systems", "VLSI & RTOS", 2L, "Electronics & Communication", "EC-105");
        saveFaculty(null, "FAC004", "Kavitha", "Menon", "kavitha.menon@edupulse.edu", "Assistant Professor", "M.Tech CSE", "Cloud Native DevOps & Security", 1L, "Computer Science & Engineering", "CS-308");
        saveFaculty(null, "FAC005", "Vikram", "Joshi", "vikram.joshi@edupulse.edu", "Assistant Professor", "Ph.D. AI", "NLP & Deep Learning", 3L, "Artificial Intelligence & Data Science", "AI-210");

        if (f1 != null) {
            assign(f1.getId(), 1L, "CS501", "Full Stack Web Development", 1L, "A");
            assign(f1.getId(), 2L, "CS502", "Microservices Architecture", 1L, "A");
        }
        if (f2 != null) {
            assign(f2.getId(), 3L, "CS503", "Database Management Systems", 1L, "A");
            assign(f2.getId(), 4L, "AI501", "Applied Machine Learning", 1L, "A");
        }
        if (f3 != null) {
            assign(f3.getId(), 5L, "EC501", "Embedded Systems Design", 1L, "A");
        }
    }

    private Faculty saveFaculty(Long uid, String code, String fn, String ln, String email, String desig,
                                String qual, String spec, Long deptId, String deptName, String room) {
        var existing = facultyRepo.findByEmailIgnoreCase(email);
        if (existing.isPresent()) return existing.get();
        if (facultyRepo.existsByEmployeeCodeIgnoreCase(code)) return null;
        if (uid != null && facultyRepo.findByUserId(uid).isPresent()) return null;
        Faculty f = new Faculty();
        f.setUserId(uid);
        f.setEmployeeCode(code);
        f.setFirstName(fn);
        f.setLastName(ln);
        f.setEmail(email);
        f.setPhone("+91-9848000" + code.substring(3));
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
        if (assignRepo.existsByFacultyIdAndCourseIdAndSection(fid, cid, sec)) return;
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

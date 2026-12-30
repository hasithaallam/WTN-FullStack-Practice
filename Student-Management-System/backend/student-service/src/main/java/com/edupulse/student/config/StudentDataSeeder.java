package com.edupulse.student.config;

import com.edupulse.student.model.Student;
import com.edupulse.student.repository.StudentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class StudentDataSeeder implements CommandLineRunner {

    private final StudentRepository repo;
    private final boolean seedEnabled;

    public StudentDataSeeder(StudentRepository repo, @Value("${edupulse.seed.enabled:true}") boolean seedEnabled) {
        this.repo = repo;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled) return;

        // Idempotent per-record seeding: preserves all existing students and never overwrites accounts
        seed(4L, "CS2024001", "Hasitha", "Allam", "student@edupulse.edu", "+91-9876543210", LocalDate.of(2004, 5, 14), "Female", 1L, "Computer Science & Engineering", 5, 2024, "ACTIVE");
        seed(5L, "CS2024002", "Arjun", "Reddy", "arjun.reddy@edupulse.edu", "+91-9876543211", LocalDate.of(2004, 2, 18), "Male", 1L, "Computer Science & Engineering", 5, 2024, "ACTIVE");
        seed(6L, "CS2024003", "Priya", "Verma", "priya.verma@edupulse.edu", "+91-9876543212", LocalDate.of(2003, 11, 22), "Female", 1L, "Computer Science & Engineering", 5, 2024, "ACTIVE");
        seed(7L, "EC2024004", "Karthik", "Sai", "karthik.sai@edupulse.edu", "+91-9876543213", LocalDate.of(2004, 8, 9), "Male", 2L, "Electronics & Communication", 5, 2024, "ACTIVE");
        seed(8L, "AI2024005", "Sneha", "Patel", "sneha.patel@edupulse.edu", "+91-9876543214", LocalDate.of(2004, 1, 30), "Female", 3L, "Artificial Intelligence & Data Science", 5, 2024, "ACTIVE");

        // Additional fictional demo students (10 total; userId auto-links safely on first login)
        seed(null, "CS2024006", "Rohan", "Kulkarni", "rohan.kulkarni@example.edu", "+91-9876543215", LocalDate.of(2004, 4, 12), "Male", 1L, "Computer Science & Engineering", 5, 2024, "ACTIVE");
        seed(null, "EC2024007", "Divya", "Krishnan", "divya.krishnan@example.edu", "+91-9876543216", LocalDate.of(2004, 6, 25), "Female", 2L, "Electronics & Communication", 5, 2024, "ACTIVE");
        seed(null, "EC2024008", "Aditya", "Mishra", "aditya.mishra@example.edu", "+91-9876543217", LocalDate.of(2004, 9, 3), "Male", 2L, "Electronics & Communication", 5, 2024, "ACTIVE");
        seed(null, "AI2024009", "Neha", "Choudhary", "neha.choudhary@example.edu", "+91-9876543218", LocalDate.of(2004, 7, 19), "Female", 3L, "Artificial Intelligence & Data Science", 5, 2024, "ACTIVE");
        seed(null, "AI2024010", "Varun", "Deshmukh", "varun.deshmukh@example.edu", "+91-9876543219", LocalDate.of(2004, 3, 27), "Male", 3L, "Artificial Intelligence & Data Science", 5, 2024, "ACTIVE");
    }

    private void seed(Long userId, String roll, String fn, String ln, String email, String phone,
                      LocalDate dob, String gender, Long deptId, String deptName, int sem, int batch, String status) {
        if (repo.existsByRollNumberIgnoreCase(roll) || repo.existsByEmailIgnoreCase(email)) {
            return;
        }
        if (userId != null && repo.findByUserId(userId).isPresent()) {
            return;
        }
        Student s = new Student();
        s.setUserId(userId);
        s.setRollNumber(roll);
        s.setFirstName(fn);
        s.setLastName(ln);
        s.setEmail(email);
        s.setPhone(phone);
        s.setDateOfBirth(dob);
        s.setGender(gender);
        s.setAddress("Hyderabad Campus Hostels, Block B");
        s.setDepartmentId(deptId);
        s.setDepartmentName(deptName);
        s.setProgram("B.Tech");
        s.setCurrentSemester(sem);
        s.setBatchYear(batch);
        s.setGuardianName("Parent of " + fn);
        s.setGuardianPhone("+91-9000000000");
        s.setStatus(status);
        repo.save(s);
    }
}

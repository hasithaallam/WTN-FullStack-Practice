package com.edupulse.attendance.config;

import com.edupulse.attendance.model.AttendanceRecord;
import com.edupulse.attendance.repository.AttendanceRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Component
public class AttendanceDataSeeder implements CommandLineRunner {
    private final AttendanceRepository repo;
    private final boolean seedEnabled;

    public AttendanceDataSeeder(AttendanceRepository repo, @Value("${edupulse.seed.enabled:true}") boolean seedEnabled) {
        this.repo = repo;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled || repo.count() > 0) return;

        LocalDate base = LocalDate.now().minusDays(14);
        // Student 1 (Hasitha): strong attendance (~90%)
        seedSeries(1L, "CS2024001", "Hasitha Allam", 1L, "CS501", "Full Stack Web Development", 1L, base,
                new String[]{"PRESENT","PRESENT","PRESENT","PRESENT","LATE","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT"});
        seedSeries(1L, "CS2024001", "Hasitha Allam", 2L, "CS502", "Microservices Architecture", 1L, base,
                new String[]{"PRESENT","PRESENT","ABSENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT"});
        seedSeries(1L, "CS2024001", "Hasitha Allam", 3L, "CS503", "Database Management Systems", 2L, base,
                new String[]{"PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","LATE","PRESENT","PRESENT","PRESENT"});

        // Student 2 (Arjun): MEDIUM risk attendance (~70%)
        seedSeries(2L, "CS2024002", "Arjun Reddy", 1L, "CS501", "Full Stack Web Development", 1L, base,
                new String[]{"PRESENT","ABSENT","PRESENT","ABSENT","PRESENT","PRESENT","ABSENT","PRESENT","PRESENT","PRESENT"});
        seedSeries(2L, "CS2024002", "Arjun Reddy", 2L, "CS502", "Microservices Architecture", 1L, base,
                new String[]{"PRESENT","ABSENT","PRESENT","PRESENT","ABSENT","ABSENT","PRESENT","PRESENT","PRESENT","PRESENT"});

        // Student 3 (Priya): HIGH risk attendance (~50%)
        seedSeries(3L, "CS2024003", "Priya Verma", 1L, "CS501", "Full Stack Web Development", 1L, base,
                new String[]{"ABSENT","PRESENT","ABSENT","ABSENT","PRESENT","ABSENT","PRESENT","PRESENT","ABSENT","PRESENT"});
        seedSeries(3L, "CS2024003", "Priya Verma", 2L, "CS502", "Microservices Architecture", 1L, base,
                new String[]{"ABSENT","ABSENT","PRESENT","PRESENT","ABSENT","ABSENT","PRESENT","ABSENT","PRESENT","PRESENT"});

        // Student 4 (Karthik): good attendance (~85%)
        seedSeries(4L, "EC2024004", "Karthik Sai", 1L, "CS501", "Full Stack Web Development", 1L, base,
                new String[]{"PRESENT","PRESENT","PRESENT","ABSENT","PRESENT","PRESENT","PRESENT","PRESENT","LATE","PRESENT"});
        seedSeries(4L, "EC2024004", "Karthik Sai", 3L, "CS503", "Database Management Systems", 2L, base,
                new String[]{"PRESENT","PRESENT","ABSENT","PRESENT","PRESENT","ABSENT","PRESENT","PRESENT","PRESENT","PRESENT"});

        // Student 5 (Sneha): high attendance (~95%)
        seedSeries(5L, "AI2024005", "Sneha Patel", 4L, "AI501", "Applied Machine Learning", 2L, base,
                new String[]{"PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT"});
        seedSeries(5L, "AI2024005", "Sneha Patel", 3L, "CS503", "Database Management Systems", 2L, base,
                new String[]{"PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","PRESENT","LATE","PRESENT","ABSENT"});
    }

    private void seedSeries(Long sid, String roll, String name, Long cid, String code, String title,
                            Long fid, LocalDate start, String[] statuses) {
        for (int i = 0; i < statuses.length; i++) {
            AttendanceRecord r = new AttendanceRecord();
            r.setStudentId(sid); r.setStudentRollNumber(roll); r.setStudentName(name);
            r.setCourseId(cid); r.setCourseCode(code); r.setCourseTitle(title);
            r.setFacultyId(fid); r.setAttendanceDate(start.plusDays(i)); r.setStatus(statuses[i]);
            repo.save(r);
        }
    }
}

package com.edupulse.auth.config;

import com.edupulse.auth.model.Role;
import com.edupulse.auth.model.User;
import com.edupulse.auth.repository.RoleRepository;
import com.edupulse.auth.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AuthDataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(AuthDataSeeder.class);

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;
    private final String demoPassword;

    public AuthDataSeeder(
            RoleRepository roleRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${edupulse.seed.enabled:true}") boolean seedEnabled,
            @Value("${edupulse.seed.demo-password:}") String demoPassword
    ) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
        this.demoPassword = demoPassword;
    }

    @Override
    public void run(String... args) {
        Role admin = ensureRole("ADMIN");
        Role faculty = ensureRole("FACULTY");
        Role student = ensureRole("STUDENT");

        if (!seedEnabled) {
            return;
        }
        String effectivePw = (demoPassword != null && !demoPassword.isBlank())
                ? demoPassword : "EduPulse@2026";

        seedUser("Dr. Ananya Rao", "admin@edupulse.edu", effectivePw, admin, null);
        seedUser("Prof. Rajesh Sharma", "faculty@edupulse.edu", effectivePw, faculty, 1L);
        seedUser("Prof. Meera Nair", "meera.nair@edupulse.edu", effectivePw, faculty, 2L);
        seedUser("Dr. Srinivas Rao", "srinivas.rao@edupulse.edu", effectivePw, faculty, null);
        seedUser("Prof. Kavitha Menon", "kavitha.menon@edupulse.edu", effectivePw, faculty, null);
        seedUser("Prof. Vikram Joshi", "vikram.joshi@edupulse.edu", effectivePw, faculty, null);

        seedUser("Hasitha Allam", "student@edupulse.edu", effectivePw, student, 1L);
        seedUser("Arjun Reddy", "arjun.reddy@edupulse.edu", effectivePw, student, 2L);
        seedUser("Priya Verma", "priya.verma@edupulse.edu", effectivePw, student, 3L);
        seedUser("Karthik Sai", "karthik.sai@edupulse.edu", effectivePw, student, 4L);
        seedUser("Sneha Patel", "sneha.patel@edupulse.edu", effectivePw, student, 5L);
        // Additional clearly fictional demo students (auto-linked by email on first login)
        seedUser("Rohan Kulkarni", "rohan.kulkarni@example.edu", effectivePw, student, null);
        seedUser("Divya Krishnan", "divya.krishnan@example.edu", effectivePw, student, null);
        seedUser("Aditya Mishra", "aditya.mishra@example.edu", effectivePw, student, null);
        seedUser("Neha Choudhary", "neha.choudhary@example.edu", effectivePw, student, null);
        seedUser("Varun Deshmukh", "varun.deshmukh@example.edu", effectivePw, student, null);
        log.info("AuthService roles and demo accounts verified.");
    }

    private Role ensureRole(String name) {
        return roleRepository.findByName(name).orElseGet(() -> roleRepository.save(new Role(name)));
    }

    private void seedUser(String name, String email, String rawPassword, Role role, Long profileId) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setProfileId(profileId);
        u.setActive(true);
        userRepository.save(u);
    }
}

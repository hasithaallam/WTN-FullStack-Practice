package com.edupulse.auth.service;

import com.edupulse.auth.dto.AuthDtos.*;
import com.edupulse.auth.exception.ApiException;
import com.edupulse.auth.model.PasswordResetToken;
import com.edupulse.auth.model.Role;
import com.edupulse.auth.model.User;
import com.edupulse.auth.repository.PasswordResetTokenRepository;
import com.edupulse.auth.repository.RoleRepository;
import com.edupulse.auth.repository.UserRepository;
import com.edupulse.common.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AuthServiceTest {

    private UserRepository userRepository;
    private RoleRepository roleRepository;
    private PasswordResetTokenRepository tokenRepository;
    private PasswordEncoder passwordEncoder;
    private JwtUtil jwtUtil;
    private AuthEventPublisher eventPublisher;
    private StudentProfileClient studentProfileClient;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        roleRepository = mock(RoleRepository.class);
        tokenRepository = mock(PasswordResetTokenRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        jwtUtil = new JwtUtil("test-secret-key-with-more-than-32-characters-123456", 3600_000L);
        eventPublisher = mock(AuthEventPublisher.class);
        studentProfileClient = mock(StudentProfileClient.class);
        when(studentProfileClient.provisionStudentProfile(anyLong(), anyString(), anyString())).thenReturn(Optional.of(42L));
        authService = new AuthService(userRepository, roleRepository, tokenRepository, passwordEncoder, jwtUtil, eventPublisher, studentProfileClient, true);
    }

    @Test
    void registerStudent_createsHashedPasswordLinksProfileAndReturnsJwt() {
        Role studentRole = new Role("STUDENT");
        studentRole.setId(3L);
        when(userRepository.existsByEmailIgnoreCase("alice@edupulse.edu")).thenReturn(false);
        when(roleRepository.findByName("STUDENT")).thenReturn(Optional.of(studentRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) u.setId(10L);
            return u;
        });

        AuthResponse response = authService.registerStudent(new RegisterRequest("Alice Kumar", "alice@edupulse.edu", "Secret@123"));

        assertNotNull(response.token());
        assertTrue(jwtUtil.isValid(response.token()));
        assertEquals("STUDENT", response.user().role());
        assertEquals(42L, response.user().profileId());
        assertEquals(42L, jwtUtil.parseClaims(response.token()).get("pid", Number.class).longValue());
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository, times(2)).save(captor.capture());
        assertNotEquals("Secret@123", captor.getValue().getPasswordHash());
        assertTrue(passwordEncoder.matches("Secret@123", captor.getValue().getPasswordHash()));
        verify(eventPublisher, times(2)).publish(any());
    }

    @Test
    void registerStudent_partialFailureLeavesAccountUsableAndLoginReconcilesProfile() {
        Role studentRole = new Role("STUDENT");
        studentRole.setId(3L);
        when(userRepository.existsByEmailIgnoreCase("late@edupulse.edu")).thenReturn(false);
        when(roleRepository.findByName("STUDENT")).thenReturn(Optional.of(studentRole));
        when(studentProfileClient.provisionStudentProfile(anyLong(), anyString(), anyString())).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            if (u.getId() == null) u.setId(20L);
            return u;
        });

        AuthResponse regResp = authService.registerStudent(new RegisterRequest("Late Link", "late@edupulse.edu", "Secret@123"));
        assertNull(regResp.user().profileId());
        assertTrue(jwtUtil.isValid(regResp.token()));

        User stored = new User();
        stored.setId(20L);
        stored.setFullName("Late Link");
        stored.setEmail("late@edupulse.edu");
        stored.setPasswordHash(passwordEncoder.encode("Secret@123"));
        stored.setRole(studentRole);
        stored.setActive(true);
        stored.setProfileId(null);
        when(userRepository.findByEmailIgnoreCase("late@edupulse.edu")).thenReturn(Optional.of(stored));
        when(studentProfileClient.provisionStudentProfile(20L, "Late Link", "late@edupulse.edu")).thenReturn(Optional.of(77L));

        AuthResponse loginResp = authService.login(new LoginRequest("late@edupulse.edu", "Secret@123"));
        assertEquals(77L, loginResp.user().profileId());
        assertEquals(77L, jwtUtil.parseClaims(loginResp.token()).get("pid", Number.class).longValue());
    }

    @Test
    void registerStudent_duplicateEmailThrowsConflict() {
        when(userRepository.existsByEmailIgnoreCase("dup@edupulse.edu")).thenReturn(true);
        ApiException ex = assertThrows(ApiException.class,
                () -> authService.registerStudent(new RegisterRequest("Dup User", "dup@edupulse.edu", "Secret@123")));
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    }

    @Test
    void login_wrongPasswordThrowsUnauthorized() {
        User u = new User();
        u.setId(1L);
        u.setEmail("alice@edupulse.edu");
        u.setPasswordHash(passwordEncoder.encode("Correct@1"));
        u.setRole(new Role("STUDENT"));
        u.setActive(true);
        when(userRepository.findByEmailIgnoreCase("alice@edupulse.edu")).thenReturn(Optional.of(u));

        ApiException ex = assertThrows(ApiException.class,
                () -> authService.login(new LoginRequest("alice@edupulse.edu", "Wrong@1")));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    void resetPassword_validTokenUpdatesPasswordAndMarksUsed() {
        User u = new User();
        u.setId(2L);
        u.setEmail("bob@edupulse.edu");
        u.setPasswordHash(passwordEncoder.encode("Old@123"));
        u.setRole(new Role("STUDENT"));

        PasswordResetToken rt = new PasswordResetToken();
        rt.setToken("tok123");
        rt.setUser(u);
        rt.setExpiresAt(Instant.now().plus(15, ChronoUnit.MINUTES));
        rt.setUsed(false);

        when(tokenRepository.findByToken("tok123")).thenReturn(Optional.of(rt));
        when(userRepository.save(any(User.class))).thenReturn(u);
        when(tokenRepository.save(any(PasswordResetToken.class))).thenReturn(rt);

        MessageResponse resp = authService.resetPassword(new ResetPasswordRequest("tok123", "NewPass@99"));
        assertTrue(resp.message().toLowerCase().contains("reset"));
        assertTrue(rt.isUsed());
        assertTrue(passwordEncoder.matches("NewPass@99", u.getPasswordHash()));
    }

    @Test
    void refreshSession_reconcilesMissingStudentProfileAndIssuesFreshJwt() {
        Role studentRole = new Role("STUDENT");
        studentRole.setId(3L);
        User stored = new User();
        stored.setId(33L);
        stored.setFullName("Student User");
        stored.setEmail("refresh.test@edupulse.edu");
        stored.setPasswordHash(passwordEncoder.encode("Secret@123"));
        stored.setRole(studentRole);
        stored.setActive(true);
        stored.setProfileId(null);

        when(userRepository.findById(33L)).thenReturn(Optional.of(stored));
        when(studentProfileClient.provisionStudentProfile(33L, "Student User", "refresh.test@edupulse.edu"))
                .thenReturn(Optional.of(99L));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        AuthResponse refreshed = authService.refreshSession(33L);
        assertEquals(99L, refreshed.user().profileId());
        assertEquals(99L, jwtUtil.parseClaims(refreshed.token()).get("pid", Number.class).longValue());
    }
}

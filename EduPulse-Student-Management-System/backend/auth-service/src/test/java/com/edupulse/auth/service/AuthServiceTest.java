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
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        roleRepository = mock(RoleRepository.class);
        tokenRepository = mock(PasswordResetTokenRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        jwtUtil = new JwtUtil("test-secret-key-with-more-than-32-characters-123456", 3600_000L);
        eventPublisher = mock(AuthEventPublisher.class);
        authService = new AuthService(userRepository, roleRepository, tokenRepository, passwordEncoder, jwtUtil, eventPublisher, true);
    }

    @Test
    void registerStudent_createsHashedPasswordAndReturnsJwtAndPublishesEvents() {
        Role studentRole = new Role("STUDENT");
        studentRole.setId(3L);
        when(userRepository.existsByEmailIgnoreCase("alice@edupulse.edu")).thenReturn(false);
        when(roleRepository.findByName("STUDENT")).thenReturn(Optional.of(studentRole));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(10L);
            return u;
        });

        AuthResponse response = authService.registerStudent(new RegisterRequest("Alice Kumar", "alice@edupulse.edu", "Secret@123"));

        assertNotNull(response.token());
        assertTrue(jwtUtil.isValid(response.token()));
        assertEquals("STUDENT", response.user().role());
        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertNotEquals("Secret@123", captor.getValue().getPasswordHash());
        assertTrue(passwordEncoder.matches("Secret@123", captor.getValue().getPasswordHash()));
        verify(eventPublisher, times(2)).publish(any());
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
}

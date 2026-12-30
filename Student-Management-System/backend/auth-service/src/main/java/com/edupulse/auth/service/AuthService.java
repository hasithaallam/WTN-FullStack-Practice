package com.edupulse.auth.service;

import com.edupulse.auth.dto.AuthDtos.*;
import com.edupulse.auth.exception.ApiException;
import com.edupulse.auth.model.PasswordResetToken;
import com.edupulse.auth.model.Role;
import com.edupulse.auth.model.User;
import com.edupulse.auth.repository.PasswordResetTokenRepository;
import com.edupulse.auth.repository.RoleRepository;
import com.edupulse.auth.repository.UserRepository;
import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.security.JwtUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthEventPublisher eventPublisher;
    private final StudentProfileClient studentProfileClient;
    private final boolean exposeResetToken;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordResetTokenRepository tokenRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            AuthEventPublisher eventPublisher,
            StudentProfileClient studentProfileClient,
            @Value("${edupulse.auth.expose-reset-token:true}") boolean exposeResetToken
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.eventPublisher = eventPublisher;
        this.studentProfileClient = studentProfileClient;
        this.exposeResetToken = exposeResetToken;
    }

    @Transactional
    public AuthResponse registerStudent(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        Role studentRole = roleRepository.findByName("STUDENT")
                .orElseGet(() -> roleRepository.save(new Role("STUDENT")));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(studentRole);
        user.setActive(true);
        User saved = userRepository.save(user);

        // Automatically create & link student profile in StudentService (graceful partial-failure handling)
        var provisionedId = studentProfileClient.provisionStudentProfile(saved.getId(), saved.getFullName(), saved.getEmail());
        if (provisionedId.isPresent()) {
            saved.setProfileId(provisionedId.get());
            saved = userRepository.save(saved);
        }

        eventPublisher.publish(NotificationEvent.create(
                EventTopics.STUDENT_REGISTERED,
                saved.getId(),
                "STUDENT",
                "Welcome to EduPulse",
                "Your student account (" + saved.getEmail() + ") has been registered successfully.",
                "REGISTRATION",
                "/student/dashboard"
        ));
        eventPublisher.publish(NotificationEvent.create(
                EventTopics.STUDENT_REGISTERED,
                null,
                "ADMIN",
                "New Student Registered",
                saved.getFullName() + " (" + saved.getEmail() + ") registered a new student account.",
                "REGISTRATION",
                "/admin/students"
        ));

        return buildAuthResponse(saved);
    }

    @Transactional
    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account has been deactivated. Contact administrator.");
        }
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        // Auto-reconcile any student account whose profile link was missing due to an earlier partial failure
        if ("STUDENT".equalsIgnoreCase(user.getRole().getName()) && user.getProfileId() == null) {
            var provisionedId = studentProfileClient.provisionStudentProfile(user.getId(), user.getFullName(), user.getEmail());
            if (provisionedId.isPresent()) {
                user.setProfileId(provisionedId.get());
                user = userRepository.save(user);
            }
        }
        return buildAuthResponse(user);
    }

    @Transactional
    public AuthResponse refreshSession(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Your account has been deactivated. Contact administrator.");
        }
        if ("STUDENT".equalsIgnoreCase(user.getRole().getName()) && user.getProfileId() == null) {
            var provisionedId = studentProfileClient.provisionStudentProfile(user.getId(), user.getFullName(), user.getEmail());
            if (provisionedId.isPresent()) {
                user.setProfileId(provisionedId.get());
                user = userRepository.save(user);
            }
        }
        return buildAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        return toUserResponse(user);
    }

    @Transactional
    public MessageResponse changePassword(Long userId, ChangePasswordRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        return new MessageResponse("Password updated successfully", null);
    }

    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest req) {
        var userOpt = userRepository.findByEmailIgnoreCase(req.email().trim());
        if (userOpt.isEmpty()) {
            return new MessageResponse("If the account exists, a password reset token has been generated.", null);
        }
        User user = userOpt.get();
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setToken(UUID.randomUUID().toString().replace("-", ""));
        resetToken.setExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES));
        resetToken.setUsed(false);
        tokenRepository.save(resetToken);

        return new MessageResponse(
                "Password reset token generated (valid for 30 minutes).",
                exposeResetToken ? resetToken.getToken() : null
        );
    }

    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest req) {
        PasswordResetToken rt = tokenRepository.findByToken(req.token().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid reset token"));
        if (rt.isUsed() || rt.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Reset token has expired or already been used");
        }
        User user = rt.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        userRepository.save(user);
        rt.setUsed(true);
        tokenRepository.save(rt);
        return new MessageResponse("Password reset successfully. Please sign in with your new password.", null);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> listUsers(String role) {
        List<User> users = (role != null && !role.isBlank())
                ? userRepository.findByRole_Name(role.toUpperCase())
                : userRepository.findAll();
        return users.stream().map(this::toUserResponse).toList();
    }

    @Transactional
    public UserResponse adminCreateUser(AdminCreateUserRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        String roleName = req.role().toUpperCase();
        Role role = roleRepository.findByName(roleName)
                .orElseGet(() -> roleRepository.save(new Role(roleName)));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(role);
        user.setProfileId(req.profileId());
        user.setActive(true);
        return toUserResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserStatus(Long id, boolean active) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setActive(active);
        return toUserResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse linkProfile(Long id, Long profileId) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        user.setProfileId(profileId);
        return toUserResponse(userRepository.save(user));
    }

    private AuthResponse buildAuthResponse(User user) {
        String role = user.getRole().getName();
        String token = jwtUtil.generateToken(user.getId(), user.getEmail(), user.getFullName(), role, user.getProfileId());
        return new AuthResponse(token, "Bearer", jwtUtil.getExpirationMs(), toUserResponse(user));
    }

    private UserResponse toUserResponse(User u) {
        return new UserResponse(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getRole().getName(),
                u.getProfileId(),
                u.isActive(),
                u.getCreatedAt() != null ? u.getCreatedAt().toString() : null
        );
    }
}

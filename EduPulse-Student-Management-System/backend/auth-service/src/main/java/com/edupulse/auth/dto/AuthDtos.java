package com.edupulse.auth.dto;

import jakarta.validation.constraints.*;

public class AuthDtos {

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 100) String newPassword
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email String email
    ) {}

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank @Size(min = 6, max = 100) String newPassword
    ) {}

    public record AdminCreateUserRequest(
            @NotBlank @Size(min = 2, max = 120) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Pattern(regexp = "ADMIN|FACULTY|STUDENT") String role,
            Long profileId
    ) {}

    public record UpdateUserStatusRequest(boolean active) {}

    public record UpdateProfileLinkRequest(Long profileId) {}

    public record UserResponse(
            Long id,
            String fullName,
            String email,
            String role,
            Long profileId,
            boolean active,
            String createdAt
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            long expiresInMs,
            UserResponse user
    ) {}

    public record MessageResponse(
            String message,
            String resetToken
    ) {}
}

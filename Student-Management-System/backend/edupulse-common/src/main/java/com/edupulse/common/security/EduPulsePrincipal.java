package com.edupulse.common.security;

public record EduPulsePrincipal(
        Long userId,
        String email,
        String fullName,
        String role,
        Long profileId
) {
    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(role);
    }

    public boolean isFaculty() {
        return "FACULTY".equalsIgnoreCase(role);
    }

    public boolean isStudent() {
        return "STUDENT".equalsIgnoreCase(role);
    }
}

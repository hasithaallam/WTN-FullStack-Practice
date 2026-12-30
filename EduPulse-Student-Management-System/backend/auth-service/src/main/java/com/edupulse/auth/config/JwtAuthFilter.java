package com.edupulse.auth.config;

import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.common.security.JwtUtil;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    public JwtAuthFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7).trim();
            if (jwtUtil.isValid(token)) {
                Claims claims = jwtUtil.parseClaims(token);
                Long userId = claims.get("uid", Number.class) != null ? claims.get("uid", Number.class).longValue() : null;
                Long profileId = claims.get("pid", Number.class) != null ? claims.get("pid", Number.class).longValue() : null;
                String role = String.valueOf(claims.get("role"));
                String name = claims.get("name") != null ? String.valueOf(claims.get("name")) : "";
                EduPulsePrincipal principal = new EduPulsePrincipal(userId, claims.getSubject(), name, role, profileId);
                var auth = new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)));
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        } else {
            String uid = request.getHeader(JwtUtil.HEADER_USER_ID);
            String role = request.getHeader(JwtUtil.HEADER_USER_ROLE);
            if (uid != null && role != null && !role.isBlank()) {
                Long profileId = parseLongOrNull(request.getHeader(JwtUtil.HEADER_PROFILE_ID));
                EduPulsePrincipal principal = new EduPulsePrincipal(
                        parseLongOrNull(uid),
                        request.getHeader(JwtUtil.HEADER_USER_EMAIL),
                        request.getHeader(JwtUtil.HEADER_USER_NAME),
                        role,
                        profileId
                );
                var auth = new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + role)));
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        filterChain.doFilter(request, response);
    }

    private Long parseLongOrNull(String v) {
        try {
            return (v == null || v.isBlank()) ? null : Long.parseLong(v);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}

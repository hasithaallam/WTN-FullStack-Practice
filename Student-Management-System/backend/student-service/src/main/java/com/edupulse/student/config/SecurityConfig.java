package com.edupulse.student.config;

import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.common.security.JwtUtil;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public JwtUtil jwtUtil(@Value("${edupulse.jwt.secret}") String secret,
                           @Value("${edupulse.jwt.expiration-ms}") long exp) {
        return new JwtUtil(secret, exp);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtUtil jwtUtil,
            @Value("${edupulse.internal.service-key}") String internalServiceKey
    ) throws Exception {
        http.csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                        .requestMatchers("/api/students/internal/**").hasRole("INTERNAL")
                        .anyRequest().authenticated())
                .addFilterBefore(new AuthHeaderFilter(jwtUtil, internalServiceKey), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    static class AuthHeaderFilter extends OncePerRequestFilter {
        private final JwtUtil jwtUtil;
        private final byte[] internalKeyBytes;

        AuthHeaderFilter(JwtUtil jwtUtil, String internalServiceKey) {
            this.jwtUtil = jwtUtil;
            this.internalKeyBytes = internalServiceKey != null
                    ? internalServiceKey.getBytes(StandardCharsets.UTF_8) : new byte[0];
        }

        @Override
        protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                throws ServletException, IOException {
            String internalKey = req.getHeader(JwtUtil.HEADER_INTERNAL_KEY);
            if (req.getRequestURI().startsWith("/api/students/internal/")) {
                if (internalKey != null && internalKeyBytes.length > 0
                        && MessageDigest.isEqual(internalKeyBytes, internalKey.getBytes(StandardCharsets.UTF_8))) {
                    var p = new EduPulsePrincipal(0L, "internal@edupulse.local", "Internal Service", "INTERNAL", null);
                    setAuth(p);
                }
                chain.doFilter(req, res);
                return;
            }
            String h = req.getHeader("Authorization");
            if (h != null && h.startsWith("Bearer ")) {
                String tok = h.substring(7).trim();
                if (jwtUtil.isValid(tok)) {
                    Claims c = jwtUtil.parseClaims(tok);
                    Long uid = c.get("uid", Number.class) != null ? c.get("uid", Number.class).longValue() : null;
                    Long pid = c.get("pid", Number.class) != null ? c.get("pid", Number.class).longValue() : null;
                    String role = String.valueOf(c.get("role"));
                    String name = c.get("name") != null ? String.valueOf(c.get("name")) : "";
                    setAuth(new EduPulsePrincipal(uid, c.getSubject(), name, role, pid));
                }
            } else if (req.getHeader(JwtUtil.HEADER_USER_ID) != null && req.getHeader(JwtUtil.HEADER_USER_ROLE) != null) {
                setAuth(new EduPulsePrincipal(
                        parseLong(req.getHeader(JwtUtil.HEADER_USER_ID)),
                        req.getHeader(JwtUtil.HEADER_USER_EMAIL),
                        req.getHeader(JwtUtil.HEADER_USER_NAME),
                        req.getHeader(JwtUtil.HEADER_USER_ROLE),
                        parseLong(req.getHeader(JwtUtil.HEADER_PROFILE_ID))
                ));
            }
            chain.doFilter(req, res);
        }

        private void setAuth(EduPulsePrincipal p) {
            SecurityContextHolder.getContext().setAuthentication(
                    new UsernamePasswordAuthenticationToken(p, null, List.of(new SimpleGrantedAuthority("ROLE_" + p.role()))));
        }

        private Long parseLong(String v) {
            try { return (v == null || v.isBlank()) ? null : Long.parseLong(v); } catch (NumberFormatException e) { return null; }
        }
    }
}

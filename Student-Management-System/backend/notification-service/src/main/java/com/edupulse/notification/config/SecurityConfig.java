package com.edupulse.notification.config;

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
import org.springframework.http.HttpMethod;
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
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtUtil jwtUtil) throws Exception {
        http.csrf(c -> c.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                        .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/faqs").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(new OncePerRequestFilter() {
                    @Override
                    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                            throws ServletException, IOException {
                        String h = req.getHeader("Authorization");
                        if (h != null && h.startsWith("Bearer ")) {
                            String tok = h.substring(7).trim();
                            if (jwtUtil.isValid(tok)) {
                                Claims c = jwtUtil.parseClaims(tok);
                                Long uid = c.get("uid", Number.class) != null ? c.get("uid", Number.class).longValue() : null;
                                Long pid = c.get("pid", Number.class) != null ? c.get("pid", Number.class).longValue() : null;
                                String role = String.valueOf(c.get("role"));
                                String name = c.get("name") != null ? String.valueOf(c.get("name")) : "";
                                var p = new EduPulsePrincipal(uid, c.getSubject(), name, role, pid);
                                SecurityContextHolder.getContext().setAuthentication(
                                        new UsernamePasswordAuthenticationToken(p, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
                            }
                        } else if (req.getHeader(JwtUtil.HEADER_USER_ID) != null && req.getHeader(JwtUtil.HEADER_USER_ROLE) != null) {
                            String role = req.getHeader(JwtUtil.HEADER_USER_ROLE);
                            var p = new EduPulsePrincipal(parse(req.getHeader(JwtUtil.HEADER_USER_ID)),
                                    req.getHeader(JwtUtil.HEADER_USER_EMAIL), req.getHeader(JwtUtil.HEADER_USER_NAME),
                                    role, parse(req.getHeader(JwtUtil.HEADER_PROFILE_ID)));
                            SecurityContextHolder.getContext().setAuthentication(
                                    new UsernamePasswordAuthenticationToken(p, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
                        }
                        chain.doFilter(req, res);
                    }
                    private Long parse(String v) { try { return (v == null || v.isBlank()) ? null : Long.parseLong(v); } catch (Exception e) { return null; } }
                }, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}

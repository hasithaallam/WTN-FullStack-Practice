package com.edupulse.gateway.filter;

import com.edupulse.common.dto.ErrorResponse;
import com.edupulse.common.security.JwtUtil;
import com.edupulse.common.util.JsonUtil;
import io.jsonwebtoken.Claims;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.List;

@Component
public class JwtGatewayFilter implements GlobalFilter, Ordered {

    private static final List<String> PUBLIC_PATHS = List.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/forgot-password",
            "/api/auth/reset-password",
            "/actuator/health",
            "/actuator/info"
    );

    private final JwtUtil jwtUtil;

    public JwtGatewayFilter(
            @Value("${edupulse.jwt.secret}") String secret,
            @Value("${edupulse.jwt.expiration-ms:86400000}") long expirationMs
    ) {
        this.jwtUtil = new JwtUtil(secret, expirationMs);
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path = request.getURI().getPath();

        // Always strip spoofable client identity and internal service headers first
        ServerHttpRequest sanitized = request.mutate()
                .headers(h -> {
                    h.remove(JwtUtil.HEADER_USER_ID);
                    h.remove(JwtUtil.HEADER_USER_EMAIL);
                    h.remove(JwtUtil.HEADER_USER_ROLE);
                    h.remove(JwtUtil.HEADER_PROFILE_ID);
                    h.remove(JwtUtil.HEADER_USER_NAME);
                    h.remove(JwtUtil.HEADER_INTERNAL_KEY);
                })
                .build();

        if (path.startsWith("/api/students/internal/")) {
            return errorResponse(exchange, HttpStatus.FORBIDDEN, "Forbidden", "Internal endpoint is not externally accessible");
        }

        if (request.getMethod() == HttpMethod.OPTIONS || isPublic(path, request.getMethod())) {
            return chain.filter(exchange.mutate().request(sanitized).build());
        }

        String authHeader = sanitized.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            return unauthorized(exchange, "Missing or invalid Authorization header");
        }

        String token = authHeader.substring(7).trim();
        if (!jwtUtil.isValid(token)) {
            return unauthorized(exchange, "JWT token is expired or invalid");
        }

        Claims claims = jwtUtil.parseClaims(token);
        ServerHttpRequest enriched = sanitized.mutate()
                .header(JwtUtil.HEADER_USER_ID, str(claims.get("uid")))
                .header(JwtUtil.HEADER_USER_EMAIL, str(claims.getSubject()))
                .header(JwtUtil.HEADER_USER_ROLE, str(claims.get("role")))
                .header(JwtUtil.HEADER_USER_NAME, str(claims.get("name")))
                .header(JwtUtil.HEADER_PROFILE_ID, str(claims.get("pid")))
                .build();

        return chain.filter(exchange.mutate().request(enriched).build());
    }

    private boolean isPublic(String path, HttpMethod method) {
        if (PUBLIC_PATHS.stream().anyMatch(path::equals)) return true;
        return method == HttpMethod.GET && path.equals("/api/faqs");
    }

    private Mono<Void> unauthorized(ServerWebExchange exchange, String message) {
        return errorResponse(exchange, HttpStatus.UNAUTHORIZED, "Unauthorized", message);
    }

    private Mono<Void> errorResponse(ServerWebExchange exchange, HttpStatus status, String error, String message) {
        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] bytes = JsonUtil.toJson(ErrorResponse.of(status.value(), error, message, exchange.getRequest().getURI().getPath()))
                .getBytes(StandardCharsets.UTF_8);
        exchange.getResponse().getHeaders().setContentLength(bytes.length);
        DataBuffer buf = exchange.getResponse().bufferFactory().wrap(bytes);
        return exchange.getResponse().writeWith(Mono.just(buf));
    }

    private String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }

    @Override
    public int getOrder() {
        return -100;
    }
}

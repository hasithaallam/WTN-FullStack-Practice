package com.edupulse.gateway.filter;

import com.edupulse.common.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class JwtGatewayFilterTest {

    private static final String SECRET = "test-gateway-secret-key-with-more-than-32-characters-123";
    private final JwtGatewayFilter filter = new JwtGatewayFilter(SECRET, 3600_000L);
    private final JwtUtil jwtUtil = new JwtUtil(SECRET, 3600_000L);

    @Test
    void missingToken_returns401JsonWithContentLength() {
        var exchange = MockServerWebExchange.from(MockServerHttpRequest.get("/api/students").build());
        GatewayFilterChain chain = ex -> Mono.error(new AssertionError("Should not reach downstream"));

        filter.filter(exchange, chain).block();

        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
        assertTrue(exchange.getResponse().getHeaders().getContentLength() > 0);
        String body = exchange.getResponse().getBodyAsString().block();
        assertNotNull(body);
        assertTrue(body.contains("Missing or invalid Authorization header"));
    }

    @Test
    void invalidToken_returns401() {
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/students")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid.jwt.token")
                        .build()
        );
        GatewayFilterChain chain = ex -> Mono.error(new AssertionError("Should not reach downstream"));

        filter.filter(exchange, chain).block();

        assertEquals(HttpStatus.UNAUTHORIZED, exchange.getResponse().getStatusCode());
    }

    @Test
    void validToken_propagatesVerifiedIdentityHeaders() {
        String token = jwtUtil.generateToken(4L, "student@edupulse.edu", "Hasitha Allam", "STUDENT", 1L);
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.get("/api/students/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .header(JwtUtil.HEADER_USER_ROLE, "ADMIN") // spoof attempt
                        .build()
        );
        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();
        GatewayFilterChain chain = ex -> {
            forwarded.set(ex);
            return Mono.empty();
        };

        filter.filter(exchange, chain).block();

        assertNotNull(forwarded.get());
        var headers = forwarded.get().getRequest().getHeaders();
        assertEquals("4", headers.getFirst(JwtUtil.HEADER_USER_ID));
        assertEquals("student@edupulse.edu", headers.getFirst(JwtUtil.HEADER_USER_EMAIL));
        assertEquals("STUDENT", headers.getFirst(JwtUtil.HEADER_USER_ROLE));
        assertEquals("1", headers.getFirst(JwtUtil.HEADER_PROFILE_ID));
    }

    @Test
    void publicEndpoint_stripsSpoofedIdentityHeadersAndAllowsRequest() {
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.post("/api/auth/login")
                        .header(JwtUtil.HEADER_USER_ID, "999")
                        .header(JwtUtil.HEADER_USER_ROLE, "ADMIN")
                        .build()
        );
        AtomicReference<ServerWebExchange> forwarded = new AtomicReference<>();
        filter.filter(exchange, ex -> {
            forwarded.set(ex);
            return Mono.empty();
        }).block();

        assertNotNull(forwarded.get());
        assertNull(forwarded.get().getRequest().getHeaders().getFirst(JwtUtil.HEADER_USER_ID));
        assertNull(forwarded.get().getRequest().getHeaders().getFirst(JwtUtil.HEADER_USER_ROLE));
    }

    @Test
    void internalProvisionEndpoint_blockedExternallyWith403() {
        var exchange = MockServerWebExchange.from(
                MockServerHttpRequest.post("/api/students/internal/provision")
                        .header(JwtUtil.HEADER_INTERNAL_KEY, "spoofed-key")
                        .build()
        );
        GatewayFilterChain chain = ex -> Mono.error(new AssertionError("Should never forward internal route"));

        filter.filter(exchange, chain).block();
        assertEquals(HttpStatus.FORBIDDEN, exchange.getResponse().getStatusCode());
    }
}

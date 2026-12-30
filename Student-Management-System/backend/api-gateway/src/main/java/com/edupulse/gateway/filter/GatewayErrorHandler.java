package com.edupulse.gateway.filter;

import com.edupulse.common.dto.ErrorResponse;
import com.edupulse.common.util.JsonUtil;
import org.springframework.boot.webflux.error.ErrorWebExceptionHandler;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.net.ConnectException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.TimeoutException;

/**
 * Converts downstream connection-refused/timeout errors into clear HTTP 503 JSON responses
 * instead of generic HTTP 500 errors so the frontend can distinguish offline services from bugs.
 */
@Component
@Order(-2)
public class GatewayErrorHandler implements ErrorWebExceptionHandler {

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable ex) {
        if (exchange.getResponse().isCommitted()) {
            return Mono.error(ex);
        }

        String path = exchange.getRequest().getURI().getPath();
        Throwable root = rootCause(ex);

        HttpStatus status;
        String message;

        if (root instanceof ConnectException || ex.getClass().getSimpleName().contains("ConnectException")) {
            status = HttpStatus.SERVICE_UNAVAILABLE;
            message = resolveServiceName(path) + " is currently unavailable. Please ensure the service is running.";
        } else if (root instanceof TimeoutException) {
            status = HttpStatus.GATEWAY_TIMEOUT;
            message = resolveServiceName(path) + " timed out while responding.";
        } else if (ex instanceof ResponseStatusException rse) {
            status = HttpStatus.resolve(rse.getStatusCode().value());
            if (status == null) status = HttpStatus.INTERNAL_SERVER_ERROR;
            message = rse.getReason() != null ? rse.getReason() : status.getReasonPhrase();
        } else {
            return Mono.error(ex);
        }

        exchange.getResponse().setStatusCode(status);
        exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
        byte[] bytes = JsonUtil.toJson(ErrorResponse.of(status.value(), status.getReasonPhrase(), message, path))
                .getBytes(StandardCharsets.UTF_8);
        exchange.getResponse().getHeaders().setContentLength(bytes.length);
        DataBuffer buf = exchange.getResponse().bufferFactory().wrap(bytes);
        return exchange.getResponse().writeWith(Mono.just(buf));
    }

    private Throwable rootCause(Throwable ex) {
        Throwable cur = ex;
        while (cur.getCause() != null && cur.getCause() != cur) {
            cur = cur.getCause();
        }
        return cur;
    }

    private String resolveServiceName(String path) {
        if (path.startsWith("/api/auth")) return "AuthService (:18081)";
        if (path.startsWith("/api/students")) return "StudentService (:8082)";
        if (path.startsWith("/api/faculty")) return "FacultyService (:8083)";
        if (path.startsWith("/api/departments") || path.startsWith("/api/semesters")
                || path.startsWith("/api/courses") || path.startsWith("/api/enrollments")) return "CourseService (:8084)";
        if (path.startsWith("/api/attendance")) return "AttendanceService (:8085)";
        if (path.startsWith("/api/exams") || path.startsWith("/api/marks")
                || path.startsWith("/api/results") || path.startsWith("/api/analytics")
                || path.startsWith("/api/interventions")) return "ResultService (:8086)";
        if (path.startsWith("/api/notifications") || path.startsWith("/api/announcements")
                || path.startsWith("/api/faqs") || path.startsWith("/api/tickets")) return "NotificationService (:8087)";
        return "Downstream service";
    }
}

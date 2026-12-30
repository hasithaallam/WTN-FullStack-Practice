package com.edupulse.auth.service;

import com.edupulse.common.security.JwtUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.Optional;

@Component
public class StudentProfileClient {
    private static final Logger log = LoggerFactory.getLogger(StudentProfileClient.class);

    private final RestClient restClient;
    private final String studentServiceUrl;
    private final String internalServiceKey;

    public StudentProfileClient(
            @Value("${edupulse.services.student-url:http://localhost:8082}") String studentServiceUrl,
            @Value("${edupulse.internal.service-key}") String internalServiceKey
    ) {
        SimpleClientHttpRequestFactory rf = new SimpleClientHttpRequestFactory();
        rf.setConnectTimeout(2500);
        rf.setReadTimeout(4000);
        this.restClient = RestClient.builder().requestFactory(rf).build();
        this.studentServiceUrl = studentServiceUrl;
        this.internalServiceKey = internalServiceKey;
    }

    @SuppressWarnings("unchecked")
    public Optional<Long> provisionStudentProfile(Long userId, String fullName, String email) {
        try {
            Map<String, Object> body = Map.of(
                    "userId", userId,
                    "fullName", fullName,
                    "email", email
            );
            Map<String, Object> resp = restClient.post()
                    .uri(studentServiceUrl + "/api/students/internal/provision")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header(JwtUtil.HEADER_INTERNAL_KEY, internalServiceKey)
                    .body(body)
                    .retrieve()
                    .body(Map.class);
            if (resp != null && resp.get("id") instanceof Number num) {
                log.info("Linked auth user {} to student profile {}", userId, num.longValue());
                return Optional.of(num.longValue());
            }
            log.warn("StudentService provisioning returned empty id for user {}", userId);
        } catch (Exception ex) {
            log.warn("StudentService unavailable or failed to provision profile for user {}: {}",
                    userId, ex.getMessage());
        }
        return Optional.empty();
    }
}

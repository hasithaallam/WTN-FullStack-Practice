package com.edupulse.common.dto;

import java.time.Instant;
import java.util.Map;

public record ErrorResponse(
        String timestamp,
        int status,
        String error,
        String message,
        String path,
        Map<String, String> validationErrors
) {
    public static ErrorResponse of(int status, String error, String message, String path) {
        return new ErrorResponse(Instant.now().toString(), status, error, message, path, null);
    }

    public static ErrorResponse ofValidation(String message, String path, Map<String, String> errors) {
        return new ErrorResponse(Instant.now().toString(), 400, "Validation Failed", message, path, errors);
    }
}

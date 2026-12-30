package com.edupulse.common.dto;

import java.time.Instant;

public record NotificationEvent(
        String eventId,
        String topic,
        Long recipientUserId,
        String recipientRole,
        String title,
        String message,
        String category,
        String targetRoute,
        String occurredAt
) {
    public static NotificationEvent create(
            String topic,
            Long recipientUserId,
            String recipientRole,
            String title,
            String message,
            String category,
            String targetRoute
    ) {
        return new NotificationEvent(
                java.util.UUID.randomUUID().toString(),
                topic,
                recipientUserId,
                recipientRole,
                title,
                message,
                category,
                targetRoute,
                Instant.now().toString()
        );
    }
}

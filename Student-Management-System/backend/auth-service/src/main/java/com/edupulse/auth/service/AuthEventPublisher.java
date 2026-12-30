package com.edupulse.auth.service;

import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.util.JsonUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
public class AuthEventPublisher {
    private static final Logger log = LoggerFactory.getLogger(AuthEventPublisher.class);

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final boolean kafkaEnabled;

    public AuthEventPublisher(
            KafkaTemplate<String, String> kafkaTemplate,
            @Value("${edupulse.kafka.enabled:true}") boolean kafkaEnabled
    ) {
        this.kafkaTemplate = kafkaTemplate;
        this.kafkaEnabled = kafkaEnabled;
    }

    public void publish(NotificationEvent event) {
        if (!kafkaEnabled) {
            return;
        }
        try {
            kafkaTemplate.send(event.topic(), event.eventId(), JsonUtil.toJson(event));
            log.info("Published Kafka event [{}] to topic {}", event.eventId(), event.topic());
        } catch (Exception ex) {
            log.warn("Kafka broker unavailable; skipped event [{}] on topic {}: {}",
                    event.eventId(), event.topic(), ex.getMessage());
        }
    }
}

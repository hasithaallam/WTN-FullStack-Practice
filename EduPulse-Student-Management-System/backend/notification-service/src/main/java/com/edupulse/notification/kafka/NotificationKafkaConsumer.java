package com.edupulse.notification.kafka;

import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.util.JsonUtil;
import com.edupulse.notification.model.Notification;
import com.edupulse.notification.repository.NotificationRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
public class NotificationKafkaConsumer {
    private static final Logger log = LoggerFactory.getLogger(NotificationKafkaConsumer.class);

    private final NotificationRepository repo;

    public NotificationKafkaConsumer(NotificationRepository repo) {
        this.repo = repo;
    }

    @KafkaListener(
            topics = {
                    EventTopics.STUDENT_REGISTERED,
                    EventTopics.ENROLLMENT_COMPLETED,
                    EventTopics.ATTENDANCE_UPDATED,
                    EventTopics.ATTENDANCE_LOW,
                    EventTopics.MARKS_PUBLISHED,
                    EventTopics.RESULT_ANNOUNCED,
                    EventTopics.INTERVENTION_CREATED,
                    EventTopics.ANNOUNCEMENT_PUBLISHED
            },
            groupId = "edupulse-notification-group"
    )
    public void onEvent(String payload) {
        try {
            NotificationEvent ev = JsonUtil.fromJson(payload, NotificationEvent.class);
            Notification n = new Notification();
            n.setRecipientUserId(ev.recipientUserId());
            n.setRecipientRole(ev.recipientRole());
            n.setTitle(ev.title());
            n.setMessage(ev.message());
            n.setCategory(ev.category() != null ? ev.category() : "GENERAL");
            n.setTargetRoute(ev.targetRoute());
            n.setSourceEventTopic(ev.topic());
            n.setRead(false);
            repo.save(n);
            log.info("Consumed Kafka event [{}] from topic {} and saved notification", ev.eventId(), ev.topic());
        } catch (Exception ex) {
            log.error("Failed to process Kafka notification payload: {}", ex.getMessage());
        }
    }
}

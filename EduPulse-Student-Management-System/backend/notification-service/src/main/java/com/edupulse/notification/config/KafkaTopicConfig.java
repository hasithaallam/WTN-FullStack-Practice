package com.edupulse.notification.config;

import com.edupulse.common.kafka.EventTopics;
import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

@Configuration
@ConditionalOnProperty(name = "edupulse.kafka.enabled", havingValue = "true", matchIfMissing = true)
public class KafkaTopicConfig {

    private NewTopic topic(String name) {
        return TopicBuilder.name(name).partitions(1).replicas(1).build();
    }

    @Bean public NewTopic studentRegisteredTopic() { return topic(EventTopics.STUDENT_REGISTERED); }
    @Bean public NewTopic enrollmentCompletedTopic() { return topic(EventTopics.ENROLLMENT_COMPLETED); }
    @Bean public NewTopic attendanceUpdatedTopic() { return topic(EventTopics.ATTENDANCE_UPDATED); }
    @Bean public NewTopic attendanceLowTopic() { return topic(EventTopics.ATTENDANCE_LOW); }
    @Bean public NewTopic marksPublishedTopic() { return topic(EventTopics.MARKS_PUBLISHED); }
    @Bean public NewTopic resultAnnouncedTopic() { return topic(EventTopics.RESULT_ANNOUNCED); }
    @Bean public NewTopic interventionCreatedTopic() { return topic(EventTopics.INTERVENTION_CREATED); }
    @Bean public NewTopic announcementPublishedTopic() { return topic(EventTopics.ANNOUNCEMENT_PUBLISHED); }
}

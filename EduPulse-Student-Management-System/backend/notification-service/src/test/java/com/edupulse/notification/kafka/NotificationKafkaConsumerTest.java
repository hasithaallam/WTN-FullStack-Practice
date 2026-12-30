package com.edupulse.notification.kafka;

import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.util.JsonUtil;
import com.edupulse.notification.model.Notification;
import com.edupulse.notification.repository.NotificationRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class NotificationKafkaConsumerTest {

    @Test
    void onEvent_deserializesAndPersistsNotification() {
        NotificationRepository repo = mock(NotificationRepository.class);
        NotificationKafkaConsumer consumer = new NotificationKafkaConsumer(repo);

        NotificationEvent ev = NotificationEvent.create(
                EventTopics.ATTENDANCE_LOW, 4L, "STUDENT",
                "Low Attendance Alert", "Attendance dropped to 68%", "ATTENDANCE_ALERT", "/student/attendance"
        );
        consumer.onEvent(JsonUtil.toJson(ev));

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(repo, times(1)).save(captor.capture());
        assertEquals("Low Attendance Alert", captor.getValue().getTitle());
        assertEquals("ATTENDANCE_ALERT", captor.getValue().getCategory());
        assertEquals(EventTopics.ATTENDANCE_LOW, captor.getValue().getSourceEventTopic());
        assertFalse(captor.getValue().isRead());
    }
}

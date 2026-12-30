# EduPulse Kafka Event Flow

EduPulse uses **Apache Kafka 4.4.0 in KRaft mode** (no ZooKeeper) for asynchronous, event-driven notifications stored in `edupulse_notification.notifications`.

## Topics (Auto-created via `KafkaTopicConfig` — 1 partition, replication factor 1)

| Topic | Producer Service | Trigger | Consumer | Notification Category |
|---|---|---|---|---|
| `edupulse.student.registered` | `auth-service` | New student registration | `notification-service` | `REGISTRATION` |
| `edupulse.enrollment.completed` | `course-service` | Student enrolls in course | `notification-service` | `ENROLLMENT` |
| `edupulse.attendance.updated` | `attendance-service` | Faculty marks/updates attendance | `notification-service` | `ATTENDANCE_UPDATE` |
| `edupulse.attendance.low` | `attendance-service` | Student attendance < `75%` (≥2 classes) | `notification-service` | `ATTENDANCE_ALERT` |
| `edupulse.marks.published` | `result-service` | Exam results published | `notification-service` | `MARKS` |
| `edupulse.result.announced` | `result-service` | Semester results announced | `notification-service` | `RESULT` |
| `edupulse.intervention.created` | `result-service` | Faculty creates intervention plan | `notification-service` | `INTERVENTION` |
| `edupulse.announcement.published` | `notification-service` | Admin/Faculty posts announcement | `notification-service` | `ANNOUNCEMENT` |

## Payload Schema (`NotificationEvent`)
```json
{
  "eventId": "uuid",
  "topic": "edupulse.attendance.low",
  "recipientUserId": null,
  "recipientRole": "STUDENT",
  "title": "Low Attendance Alert: CS501",
  "message": "Priya Verma attendance dropped to 50.0% (below 75.0% threshold).",
  "category": "ATTENDANCE_ALERT",
  "targetRoute": "/student/attendance",
  "occurredAt": "2026-12-30T03:30:00Z"
}
```

## Failure Handling
- Producers configure `spring.kafka.producer.properties.max.block.ms=2000`. If the broker is temporarily stopped on an 8 GB RAM dev machine, producers catch exceptions, log a warning, and keep core academic REST APIs responsive.
- `notification-service` wraps deserialization/persistence errors in `try/catch` inside `NotificationKafkaConsumer` to prevent poison-pill listener crashes.
- Announcement publishing falls back to direct DB notification persistence if Kafka is offline.

## Local KRaft Startup & Verification
```powershell
# Start broker (320 MB heap)
.\scripts\start-kafka.ps1

# List topics (separate terminal)
C:\kafka\kafka_2.13-4.4.0\bin\windows\kafka-topics.bat --bootstrap-server localhost:9092 --list
```

package com.edupulse.common.kafka;

public final class EventTopics {
    public static final String STUDENT_REGISTERED = "edupulse.student.registered";
    public static final String ENROLLMENT_COMPLETED = "edupulse.enrollment.completed";
    public static final String ATTENDANCE_UPDATED = "edupulse.attendance.updated";
    public static final String ATTENDANCE_LOW = "edupulse.attendance.low";
    public static final String MARKS_PUBLISHED = "edupulse.marks.published";
    public static final String RESULT_ANNOUNCED = "edupulse.result.announced";
    public static final String INTERVENTION_CREATED = "edupulse.intervention.created";
    public static final String ANNOUNCEMENT_PUBLISHED = "edupulse.announcement.published";

    private EventTopics() {
    }
}

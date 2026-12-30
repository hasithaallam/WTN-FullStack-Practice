package com.edupulse.notification.config;

import com.edupulse.common.kafka.EventTopics;
import com.edupulse.notification.model.*;
import com.edupulse.notification.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class NotificationDataSeeder implements CommandLineRunner {
    private final NotificationRepository notifRepo;
    private final AnnouncementRepository announcementRepo;
    private final FaqRepository faqRepo;
    private final SupportTicketRepository ticketRepo;
    private final boolean seedEnabled;

    public NotificationDataSeeder(NotificationRepository notifRepo, AnnouncementRepository announcementRepo,
                                  FaqRepository faqRepo, SupportTicketRepository ticketRepo,
                                  @Value("${edupulse.seed.enabled:true}") boolean seedEnabled) {
        this.notifRepo = notifRepo;
        this.announcementRepo = announcementRepo;
        this.faqRepo = faqRepo;
        this.ticketRepo = ticketRepo;
        this.seedEnabled = seedEnabled;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled) return;

        if (faqRepo.count() == 0) {
            faq("Attendance", "What is the minimum attendance required for final examinations?",
                    "Students must maintain at least 75% attendance in each enrolled course. Falling below 75% automatically triggers a Kafka-driven attendance alert.", 1);
            faq("Results & Grades", "How are my grades and SGPA calculated?",
                    "Internal (40 max) and External (60 max) marks are combined into a total percentage. O=10 (90%+), A+=9 (80%+), A=8 (70%+), B+=7 (60%+), B=6 (50%+), C=5 (45%+), P=4 (40%+), F=0 (<40%).", 2);
            faq("Academic Risk", "How does EduPulse calculate my Academic Risk level?",
                    "EduPulse uses a transparent, deterministic rule-based scoring engine combining attendance percentage, average marks, failed courses, and internal-vs-external gap to classify LOW, MEDIUM, or HIGH risk with clear explanations.", 3);
            faq("Courses", "Can I enroll in the same course twice in one semester?",
                    "No. The database and CourseService enforce a uniqueness constraint on (student, course, semester) to prevent duplicate enrollments.", 4);
            faq("Account & Security", "I forgot my password. How do I reset it?",
                    "Use the Forgot Password link on the sign-in page to generate a secure 30-minute reset token and set a new password.", 5);
        }

        if (announcementRepo.count() == 0) {
            Announcement a = new Announcement();
            a.setTitle("Semester 5 Final Results Published");
            a.setContent("End-semester examination results for CS501, CS502, CS503 and AI501 are now live. Students can inspect scorecards and risk insights from their dashboard.");
            a.setAudienceRole("ALL");
            a.setPriority("HIGH");
            a.setCreatedByUserId(1L);
            a.setCreatedByName("Dr. Ananya Rao");
            announcementRepo.save(a);
        }

        if (notifRepo.count() == 0) {
            notif(4L, "STUDENT", "Welcome to EduPulse", "Your Semester 5 courses, attendance, and published results are ready on your dashboard.", "REGISTRATION", "/student/dashboard", EventTopics.STUDENT_REGISTERED);
            notif(null, "STUDENT", "Low Attendance Alert: CS501", "Attendance below 75% threshold triggers proactive faculty mentoring alerts.", "ATTENDANCE_ALERT", "/student/attendance", EventTopics.ATTENDANCE_LOW);
            notif(null, "STUDENT", "Examination Results Announced", "Semester 5 final marks and grades are now available to view.", "RESULT", "/student/results", EventTopics.RESULT_ANNOUNCED);
            notif(null, "FACULTY", "High-Risk Student Identified", "Priya Verma (CS2024003) flagged HIGH risk (rule-based score) requiring counselling follow-up.", "INTERVENTION", "/faculty/interventions", EventTopics.INTERVENTION_CREATED);
            notif(null, "ADMIN", "Semester 5 Analytics Updated", "All 5 demo student profiles, 6 courses, and examination analytics are synced.", "ANNOUNCEMENT", "/admin/analytics", EventTopics.ANNOUNCEMENT_PUBLISHED);
        }

        if (ticketRepo.count() == 0) {
            SupportTicket t = new SupportTicket();
            t.setUserId(4L); t.setUserName("Hasitha Allam"); t.setUserRole("STUDENT");
            t.setCategory("Attendance"); t.setSubject("Verify medical leave adjustment for CS502");
            t.setDescription("Requesting review of 1-day excused absence for medical check-up in CS502.");
            t.setPriority("MEDIUM"); t.setStatus("OPEN");
            ticketRepo.save(t);
        }
    }

    private void faq(String cat, String q, String a, int order) {
        Faq f = new Faq(); f.setCategory(cat); f.setQuestion(q); f.setAnswer(a); f.setDisplayOrder(order); faqRepo.save(f);
    }
    private void notif(Long uid, String role, String title, String msg, String cat, String route, String topic) {
        Notification n = new Notification();
        n.setRecipientUserId(uid); n.setRecipientRole(role); n.setTitle(title); n.setMessage(msg);
        n.setCategory(cat); n.setTargetRoute(route); n.setSourceEventTopic(topic); n.setRead(false);
        notifRepo.save(n);
    }
}

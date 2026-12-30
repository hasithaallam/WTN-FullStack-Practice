package com.edupulse.notification.controller;

import com.edupulse.common.dto.NotificationEvent;
import com.edupulse.common.kafka.EventTopics;
import com.edupulse.common.security.EduPulsePrincipal;
import com.edupulse.common.util.JsonUtil;
import com.edupulse.notification.model.*;
import com.edupulse.notification.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class NotificationController {
    private static final Logger log = LoggerFactory.getLogger(NotificationController.class);

    private final NotificationRepository notifRepo;
    private final AnnouncementRepository announcementRepo;
    private final FaqRepository faqRepo;
    private final SupportTicketRepository ticketRepo;
    private final KafkaTemplate<String, String> kafkaTemplate;
    private final boolean kafkaEnabled;

    public NotificationController(NotificationRepository notifRepo, AnnouncementRepository announcementRepo,
                                  FaqRepository faqRepo, SupportTicketRepository ticketRepo,
                                  KafkaTemplate<String, String> kafkaTemplate,
                                  @Value("${edupulse.kafka.enabled:true}") boolean kafkaEnabled) {
        this.notifRepo = notifRepo;
        this.announcementRepo = announcementRepo;
        this.faqRepo = faqRepo;
        this.ticketRepo = ticketRepo;
        this.kafkaTemplate = kafkaTemplate;
        this.kafkaEnabled = kafkaEnabled;
    }

    public record TicketUpdateRequest(String status, String resolutionNotes) {}

    // ---- Notifications ----
    @GetMapping("/notifications")
    public List<Notification> myNotifications(@AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.isAdmin()) return notifRepo.findAll().stream()
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt())).toList();
        return notifRepo.findForUser(principal.userId(), principal.role());
    }

    @GetMapping("/notifications/unread-count")
    public Map<String, Long> unreadCount(@AuthenticationPrincipal EduPulsePrincipal principal) {
        return Map.of("unreadCount", notifRepo.countUnreadForUser(principal.userId(), principal.role()));
    }

    @PatchMapping("/notifications/{id}/read")
    public Notification markRead(@PathVariable Long id) {
        Notification n = notifRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        n.setRead(true);
        return notifRepo.save(n);
    }

    @PostMapping("/notifications/mark-all-read")
    public Map<String, Object> markAllRead(@AuthenticationPrincipal EduPulsePrincipal principal) {
        List<Notification> list = principal.isAdmin() ? notifRepo.findAll() : notifRepo.findForUser(principal.userId(), principal.role());
        list.forEach(n -> n.setRead(true));
        notifRepo.saveAll(list);
        return Map.of("updated", list.size());
    }

    @PostMapping("/notifications/send")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Notification> sendAlert(@RequestBody Notification req) {
        if (req.getCategory() == null || req.getCategory().isBlank()) req.setCategory("ACADEMIC_ALERT");
        req.setSourceEventTopic("direct.faculty.alert");
        req.setRead(false);
        return ResponseEntity.status(HttpStatus.CREATED).body(notifRepo.save(req));
    }

    // ---- Announcements ----
    @GetMapping("/announcements")
    public List<Announcement> listAnnouncements() {
        return announcementRepo.findAllByOrderByCreatedAtDesc();
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasAnyRole('ADMIN','FACULTY')")
    public ResponseEntity<Announcement> publishAnnouncement(@RequestBody Announcement body,
                                                            @AuthenticationPrincipal EduPulsePrincipal principal) {
        body.setCreatedByUserId(principal.userId());
        body.setCreatedByName(principal.fullName());
        if (body.getAudienceRole() == null || body.getAudienceRole().isBlank()) body.setAudienceRole("ALL");
        if (body.getPriority() == null || body.getPriority().isBlank()) body.setPriority("NORMAL");
        Announcement saved = announcementRepo.save(body);

        String targetRoute = "FACULTY".equalsIgnoreCase(saved.getAudienceRole()) ? "/faculty/notifications"
                : "STUDENT".equalsIgnoreCase(saved.getAudienceRole()) ? "/student/notifications" : "/notifications";

        NotificationEvent ev = NotificationEvent.create(
                EventTopics.ANNOUNCEMENT_PUBLISHED, null,
                "ALL".equalsIgnoreCase(saved.getAudienceRole()) ? null : saved.getAudienceRole().toUpperCase(),
                saved.getTitle(), saved.getContent(), "ANNOUNCEMENT", targetRoute
        );
        if (kafkaEnabled) {
            try {
                kafkaTemplate.send(ev.topic(), ev.eventId(), JsonUtil.toJson(ev));
            } catch (Exception ex) {
                log.warn("Kafka unavailable; persisting announcement notification directly: {}", ex.getMessage());
                saveFallbackNotification(ev);
            }
        } else {
            saveFallbackNotification(ev);
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    private void saveFallbackNotification(NotificationEvent ev) {
        Notification n = new Notification();
        n.setRecipientRole(ev.recipientRole());
        n.setTitle(ev.title());
        n.setMessage(ev.message());
        n.setCategory(ev.category());
        n.setTargetRoute(ev.targetRoute());
        n.setSourceEventTopic(ev.topic());
        n.setRead(false);
        notifRepo.save(n);
    }

    // ---- Help Centre: FAQs & Support Tickets ----
    @GetMapping("/faqs")
    public List<Faq> faqs() {
        return faqRepo.findAllByOrderByDisplayOrderAsc();
    }

    @GetMapping("/tickets")
    public List<SupportTicket> tickets(@AuthenticationPrincipal EduPulsePrincipal principal) {
        if (principal.isAdmin()) return ticketRepo.findAllByOrderByCreatedAtDesc();
        return ticketRepo.findByUserIdOrderByCreatedAtDesc(principal.userId());
    }

    @PostMapping("/tickets")
    public ResponseEntity<SupportTicket> createTicket(@RequestBody SupportTicket body,
                                                      @AuthenticationPrincipal EduPulsePrincipal principal) {
        body.setUserId(principal.userId());
        body.setUserName(principal.fullName());
        body.setUserRole(principal.role());
        if (body.getPriority() == null || body.getPriority().isBlank()) body.setPriority("MEDIUM");
        body.setStatus("OPEN");
        return ResponseEntity.status(HttpStatus.CREATED).body(ticketRepo.save(body));
    }

    @PatchMapping("/tickets/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public SupportTicket updateTicket(@PathVariable Long id, @RequestBody TicketUpdateRequest req) {
        SupportTicket t = ticketRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Support ticket not found"));
        if (req.status() != null && !req.status().isBlank()) t.setStatus(req.status().toUpperCase());
        if (req.resolutionNotes() != null) t.setResolutionNotes(req.resolutionNotes());
        return ticketRepo.save(t);
    }
}

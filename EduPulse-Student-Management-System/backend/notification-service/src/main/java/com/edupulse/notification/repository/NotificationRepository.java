package com.edupulse.notification.repository;

import com.edupulse.notification.model.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    @Query("""
            SELECT n FROM Notification n
            WHERE n.recipientUserId = :userId
               OR (n.recipientUserId IS NULL AND (n.recipientRole = :role OR n.recipientRole = 'ALL' OR n.recipientRole IS NULL))
            ORDER BY n.createdAt DESC
            """)
    List<Notification> findForUser(@Param("userId") Long userId, @Param("role") String role);

    @Query("""
            SELECT COUNT(n) FROM Notification n
            WHERE n.isRead = false AND (
                n.recipientUserId = :userId
                OR (n.recipientUserId IS NULL AND (n.recipientRole = :role OR n.recipientRole = 'ALL' OR n.recipientRole IS NULL))
            )
            """)
    long countUnreadForUser(@Param("userId") Long userId, @Param("role") String role);
}

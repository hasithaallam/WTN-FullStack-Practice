package com.edupulse.notification.repository;

import com.edupulse.notification.model.Faq;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FaqRepository extends JpaRepository<Faq, Long> {
    List<Faq> findAllByOrderByDisplayOrderAsc();
}

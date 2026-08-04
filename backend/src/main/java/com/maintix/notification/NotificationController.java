package com.maintix.notification;

import com.maintix.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/notifications")
@Tag(name = "Notifications")
public class NotificationController {

    private final NotificationRepository repo;

    public NotificationController(NotificationRepository repo) { this.repo = repo; }

    @GetMapping
    @Operation(summary = "My notifications")
    public List<NotificationDto> mine(@AuthenticationPrincipal AuthenticatedUser me) {
        return repo.findByUserIdOrderByCreatedAtDesc(me.id()).stream().map(NotificationDto::from).toList();
    }

    @GetMapping("/unread-count")
    @Operation(summary = "Unread notification count")
    public Map<String,Long> unreadCount(@AuthenticationPrincipal AuthenticatedUser me) {
        return Map.of("count", repo.countByUserIdAndReadFalse(me.id()));
    }

    @PostMapping("/{id}/read")
    @Operation(summary = "Mark as read")
    public Map<String,Object> markRead(@PathVariable UUID id) {
        repo.findById(id).ifPresent(n -> { n.setRead(true); repo.save(n); });
        return Map.of("ok", true);
    }

    @PostMapping("/read-all")
    @Operation(summary = "Mark all as read")
    public Map<String,Object> readAll(@AuthenticationPrincipal AuthenticatedUser me) {
        repo.findByUserIdOrderByCreatedAtDesc(me.id()).forEach(n -> {
            if (!n.isRead()) { n.setRead(true); repo.save(n); }
        });
        return Map.of("ok", true);
    }
}
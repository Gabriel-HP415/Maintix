package com.maintix.notification;

import java.time.Instant;
import java.util.UUID;

public record NotificationDto(
    UUID id,
    UUID userId,
    String type,
    String title,
    String message,
    String linkUrl,
    boolean read,
    Instant createdAt
) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(
            n.getId(), n.getUserId(), n.getType(), n.getTitle(),
            n.getMessage(), n.getLinkUrl(), n.isRead(), n.getCreatedAt()
        );
    }
}
package com.maintix.pm;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record PmScheduleDto(
    UUID id,
    String title,
    String description,
    UUID equipmentId,
    String equipmentName,
    String equipmentAssetTag,
    UUID assigneeId,
    String assigneeName,
    String frequency,
    LocalDate nextDueAt,
    LocalDate lastDoneAt,
    Double estimatedHours,
    boolean active,
    Instant createdAt,
    Instant updatedAt
) {
    public static PmScheduleDto from(PmSchedule p) {
        return new PmScheduleDto(
            p.getId(), p.getTitle(), p.getDescription(),
            p.getEquipment() != null ? p.getEquipment().getId() : null,
            p.getEquipment() != null ? p.getEquipment().getName() : null,
            p.getEquipment() != null ? p.getEquipment().getAssetTag() : null,
            p.getAssignee() != null ? p.getAssignee().getId() : null,
            p.getAssignee() != null ? p.getAssignee().getFullName() : null,
            p.getFrequency().name(), p.getNextDueAt(), p.getLastDoneAt(),
            p.getEstimatedHours(), p.isActive(),
            p.getCreatedAt(), p.getUpdatedAt()
        );
    }
}
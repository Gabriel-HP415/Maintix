package com.maintix.workorder;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record WorkOrderDto(
        UUID id,
        @Size(max = 30) String woNumber,

        @NotBlank(message = "Title is required")
        @Size(max = 200, message = "Title must be at most 200 characters")
        String title,

        @Size(max = 2000) String description,
        String status,
        String priority,
        String type,

        UUID equipmentId,
        String equipmentName,
        String equipmentAssetTag,
        UUID assigneeId,
        String assigneeName,
        String assigneeAvatar,
        UUID reporterId,
        String reporterName,

        LocalDate dueDate,
        Instant startedAt,
        Instant completedAt,

        @DecimalMin(value = "0.0") Double estimatedHours,
        @DecimalMin(value = "0.0") Double actualHours,
        @DecimalMin(value = "0.0") BigDecimal cost,

        Instant createdAt,
        Instant updatedAt
) {
    public static WorkOrderDto from(WorkOrder w) {
        return new WorkOrderDto(
                w.getId(), w.getWoNumber(), w.getTitle(), w.getDescription(),
                w.getStatus().name(), w.getPriority().name(), w.getType().name(),
                w.getEquipment() != null ? w.getEquipment().getId() : null,
                w.getEquipment() != null ? w.getEquipment().getName() : null,
                w.getEquipment() != null ? w.getEquipment().getAssetTag() : null,
                w.getAssignee() != null ? w.getAssignee().getId() : null,
                w.getAssignee() != null ? w.getAssignee().getFullName() : null,
                w.getAssignee() != null ? w.getAssignee().getAvatarUrl() : null,
                w.getReporter() != null ? w.getReporter().getId() : null,
                w.getReporter() != null ? w.getReporter().getFullName() : null,
                w.getDueDate(), w.getStartedAt(), w.getCompletedAt(),
                w.getEstimatedHours(), w.getActualHours(), w.getCost(),
                w.getCreatedAt(), w.getUpdatedAt()
        );
    }
}

package com.maintix.workorder;

import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.UUID;

public record WorkOrderChecklistItemDto(
        UUID id,
        UUID workOrderId,
        @NotNull @Min(0) Integer position,
        @NotBlank @Size(max = 300) String label,
        boolean done,
        Instant doneAt,
        UUID doneById,
        String doneByName,
        Instant createdAt
) {
    public static WorkOrderChecklistItemDto from(WorkOrderChecklistItem i) {
        return new WorkOrderChecklistItemDto(
                i.getId(),
                i.getWorkOrder() == null ? null : i.getWorkOrder().getId(),
                i.getPosition(),
                i.getLabel(),
                i.isDone(),
                i.getDoneAt(),
                i.getDoneBy() == null ? null : i.getDoneBy().getId(),
                i.getDoneBy() == null ? null : i.getDoneBy().getFullName(),
                i.getCreatedAt()
        );
    }
}
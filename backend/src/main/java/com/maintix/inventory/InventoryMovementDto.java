package com.maintix.inventory;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record InventoryMovementDto(
        UUID id,
        UUID partId,
        String partSku,
        String partName,
        int delta,
        int quantityAfter,
        String reason,
        String note,
        UUID workOrderId,
        String workOrderNumber,
        UUID actorId,
        String actorName,
        Instant createdAt
) {
    public static InventoryMovementDto from(InventoryMovement m) {
        return new InventoryMovementDto(
                m.getId(),
                m.getPart().getId(),
                m.getPart().getSku(),
                m.getPart().getName(),
                m.getDelta(),
                m.getQuantityAfter(),
                m.getReason(),
                m.getNote(),
                m.getWorkOrder() != null ? m.getWorkOrder().getId() : null,
                m.getWorkOrder() != null ? m.getWorkOrder().getWoNumber() : null,
                m.getActor() != null ? m.getActor().getId() : null,
                m.getActor() != null ? m.getActor().getFullName() : null,
                m.getCreatedAt()
        );
    }
}

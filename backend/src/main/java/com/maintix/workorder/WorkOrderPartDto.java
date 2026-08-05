package com.maintix.workorder;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record WorkOrderPartDto(
        UUID workOrderId,
        UUID partId,
        String partSku,
        String partName,
        @NotNull @Min(1) Integer quantity,
        @DecimalMin("0.0") BigDecimal unitCostSnapshot,
        Instant createdAt
) {
    public static WorkOrderPartDto from(WorkOrderPart p) {
        return new WorkOrderPartDto(
                p.getWorkOrder() == null ? null : p.getWorkOrder().getId(),
                p.getPart() == null ? null : p.getPart().getId(),
                p.getPart() == null ? null : p.getPart().getSku(),
                p.getPart() == null ? null : p.getPart().getName(),
                p.getQuantity(),
                p.getUnitCostSnapshot(),
                p.getCreatedAt()
        );
    }
}
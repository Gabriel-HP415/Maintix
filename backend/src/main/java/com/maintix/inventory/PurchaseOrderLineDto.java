package com.maintix.inventory;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.util.UUID;

public record PurchaseOrderLineDto(
        UUID id,
        @NotNull UUID partId,
        String partSku,
        String partName,
        @NotNull @Min(1) Integer quantity,
        @NotNull @DecimalMin("0.0") BigDecimal unitCost,
        @NotNull @DecimalMin("0.0") BigDecimal lineTotal,
        @Min(0) Integer receivedQty
) {
    public static PurchaseOrderLineDto from(PurchaseOrderLine l) {
        return new PurchaseOrderLineDto(
                l.getId(),
                l.getPart() == null ? null : l.getPart().getId(),
                l.getPart() == null ? null : l.getPart().getSku(),
                l.getPart() == null ? null : l.getPart().getName(),
                l.getQuantity(),
                l.getUnitCost(),
                l.getLineTotal(),
                l.getReceivedQty()
        );
    }
}
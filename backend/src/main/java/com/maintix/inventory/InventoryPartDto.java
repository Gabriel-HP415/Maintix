package com.maintix.inventory;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record InventoryPartDto(
        UUID id,
        @NotBlank @Size(max = 50) String sku,
        @NotBlank @Size(max = 200) String name,
        @Size(max = 500) String description,
        @Size(max = 50) String category,
        @Size(max = 30) String unit,
        @NotNull @Min(0) Integer quantityOnHand,
        @NotNull @Min(0) Integer reorderPoint,
        @Min(1) Integer reorderQuantity,
        @DecimalMin(value = "0.0") BigDecimal unitCost,
        @Size(max = 150) String location,
        @Size(max = 80) String supplier,
        @Size(max = 500) String imageUrl,
        boolean lowStock,
        Instant createdAt,
        Instant updatedAt
) {
    public static InventoryPartDto from(InventoryPart p) {
        boolean low = p.getQuantityOnHand() != null && p.getReorderPoint() != null
                && p.getQuantityOnHand() <= p.getReorderPoint();
        return new InventoryPartDto(
                p.getId(), p.getSku(), p.getName(), p.getDescription(), p.getCategory(),
                p.getUnit(), p.getQuantityOnHand(), p.getReorderPoint(), p.getReorderQuantity(),
                p.getUnitCost(), p.getLocation(), p.getSupplier(), p.getImageUrl(),
                low, p.getCreatedAt(), p.getUpdatedAt()
        );
    }
}

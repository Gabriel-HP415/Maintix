package com.maintix.equipment;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record EquipmentDto(
        UUID id,

        @NotBlank(message = "Asset tag is required")
        @Size(max = 50, message = "Asset tag must be at most 50 characters")
        String assetTag,

        @NotBlank(message = "Equipment name is required")
        @Size(max = 200)
        String name,

        @Size(max = 100) String manufacturer,
        @Size(max = 100) String model,
        @Size(max = 100) String serialNumber,

        String category,
        String status,

        UUID departmentId,
        String departmentName,
        @Size(max = 150) String location,

        LocalDate installedAt,
        LocalDate warrantyExpiresAt,
        LocalDate lastMaintenanceAt,
        LocalDate nextMaintenanceAt,

        @Min(0) @Max(100) Integer healthScore,
        @Size(max = 20) String criticality,

        @DecimalMin(value = "0.0", inclusive = true) BigDecimal purchaseCost,

        @Size(max = 500) String imageUrl,
        @Size(max = 2000) String notes,

        Instant createdAt,
        Instant updatedAt
) {
    public static EquipmentDto from(Equipment e) {
        return new EquipmentDto(
                e.getId(), e.getAssetTag(), e.getName(), e.getManufacturer(),
                e.getModel(), e.getSerialNumber(),
                e.getCategory() != null ? e.getCategory().name() : null,
                e.getStatus().name(),
                e.getDepartment() != null ? e.getDepartment().getId() : null,
                e.getDepartment() != null ? e.getDepartment().getName() : null,
                e.getLocation(), e.getInstalledAt(), e.getWarrantyExpiresAt(),
                e.getLastMaintenanceAt(), e.getNextMaintenanceAt(),
                e.getHealthScore(), e.getCriticality(), e.getPurchaseCost(),
                e.getImageUrl(), e.getNotes(), e.getCreatedAt(), e.getUpdatedAt()
        );
    }
}

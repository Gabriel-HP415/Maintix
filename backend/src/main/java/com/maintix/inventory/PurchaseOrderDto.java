package com.maintix.inventory;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record PurchaseOrderDto(
        UUID id,
        @NotBlank @Size(max = 30) String poNumber,
        @NotNull UUID supplierId,
        String supplierName,
        PurchaseOrder.Status status,                   // optional on create; service defaults to DRAFT
        @NotNull LocalDate orderDate,
        LocalDate expectedDate,
        LocalDate receivedDate,
        BigDecimal totalCost,                            // optional on create; service computes from lines
        @Size(max = 500) String notes,
        UUID createdById,
        String createdByName,
        UUID approvedById,
        String approvedByName,
        @Valid List<PurchaseOrderLineDto> lines,
        Instant createdAt,
        Instant updatedAt
) {
    public static PurchaseOrderDto from(PurchaseOrder p) {
        return new PurchaseOrderDto(
                p.getId(),
                p.getPoNumber(),
                p.getSupplier() == null ? null : p.getSupplier().getId(),
                p.getSupplier() == null ? null : p.getSupplier().getName(),
                p.getStatus(),
                p.getOrderDate(),
                p.getExpectedDate(),
                p.getReceivedDate(),
                p.getTotalCost() == null ? BigDecimal.ZERO : p.getTotalCost(),
                p.getNotes(),
                p.getCreatedBy() == null ? null : p.getCreatedBy().getId(),
                p.getCreatedBy() == null ? null : p.getCreatedBy().getFullName(),
                p.getApprovedBy() == null ? null : p.getApprovedBy().getId(),
                p.getApprovedBy() == null ? null : p.getApprovedBy().getFullName(),
                p.getLines() == null ? List.of()
                        : p.getLines().stream().map(PurchaseOrderLineDto::from).toList(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }
}
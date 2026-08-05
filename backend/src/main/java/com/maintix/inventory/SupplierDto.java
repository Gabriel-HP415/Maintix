package com.maintix.inventory;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record SupplierDto(
        UUID id,
        @NotBlank @Size(max = 30) String code,
        @NotBlank @Size(max = 200) String name,
        @Size(max = 150) String contactName,
        @Email @Size(max = 150) String email,
        @Size(max = 30) String phone,
        @Size(max = 300) String address,
        @Size(max = 50) String taxId,
        @Size(max = 500) String notes,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {
    public static SupplierDto from(Supplier s) {
        return new SupplierDto(
                s.getId(), s.getCode(), s.getName(), s.getContactName(),
                s.getEmail(), s.getPhone(), s.getAddress(), s.getTaxId(),
                s.getNotes(), s.isActive(), s.getCreatedAt(), s.getUpdatedAt()
        );
    }
}
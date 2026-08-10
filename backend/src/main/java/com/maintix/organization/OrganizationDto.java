package com.maintix.organization;

import java.time.Instant;
import java.util.UUID;

public record OrganizationDto(
    UUID id,
    String name,
    String slug,
    String industry,
    String phone,
    String address,
    String employeeCount,
    String maintTeamSize,
    boolean active,
    Instant createdAt,
    Instant updatedAt
) {
    public static OrganizationDto from(Organization o) {
        return new OrganizationDto(
            o.getId(),
            o.getName(),
            o.getSlug(),
            o.getIndustry(),
            o.getPhone(),
            o.getAddress(),
            o.getEmployeeCount(),
            o.getMaintTeamSize(),
            o.isActive(),
            o.getCreatedAt(),
            o.getUpdatedAt()
        );
    }
}

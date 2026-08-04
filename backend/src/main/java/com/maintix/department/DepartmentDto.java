package com.maintix.department;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record DepartmentDto(
        UUID id,
        @NotBlank @Size(max = 150) String name,
        @Size(max = 500) String description,
        @Size(max = 100) String location,
        UUID parentId,
        UUID managerId,
        Integer employeeCount,
        Integer equipmentCount,
        @Size(max = 30) String icon,
        Instant createdAt,
        Instant updatedAt
) {
    public static DepartmentDto from(Department d) {
        return new DepartmentDto(
                d.getId(), d.getName(), d.getDescription(), d.getLocation(),
                d.getParent() == null ? null : d.getParent().getId(),
                d.getManagerId(), d.getEmployeeCount(), d.getEquipmentCount(),
                d.getIcon(), d.getCreatedAt(), d.getUpdatedAt()
        );
    }

    public record TreeNode(DepartmentDto node, List<TreeNode> children) {}
}

package com.maintix.user;

import com.maintix.department.Department;
import com.maintix.organization.Organization;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

public record UserDto(
        UUID id,
        @Email @Size(max = 150) String email,
        @NotBlank @Size(max = 150) String fullName,
        @Size(max = 30) String phone,
        @Size(max = 500) String avatarUrl,
        @NotBlank String role,
        UUID departmentId,
        String departmentName,
        @Size(max = 80) String jobTitle,
        boolean active,
        Instant createdAt,
        Instant updatedAt,
        /** Organization this user belongs to — used in JWT for tenant isolation. */
        UUID organizationId,
        String organizationName
) implements Serializable {

    private static final long serialVersionUID = 1L;

    public static UserDto from(User u) {
        Department d = safeDepartment(u);
        Organization org = safeOrganization(u);
        return new UserDto(
                u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), u.getAvatarUrl(),
                u.getRole().name(),
                d == null ? null : d.getId(),
                d == null ? null : d.getName(),
                u.getJobTitle(), u.isActive(), u.getCreatedAt(), u.getUpdatedAt(),
                org == null ? null : org.getId(),
                org == null ? null : org.getName()
        );
    }

    private static Department safeDepartment(User u) {
        try { return u.getDepartment(); } catch (Exception ex) { return null; }
    }

    private static Organization safeOrganization(User u) {
        try { return u.getOrganization(); } catch (Exception ex) { return null; }
    }
}

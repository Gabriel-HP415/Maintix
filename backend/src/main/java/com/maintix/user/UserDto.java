package com.maintix.user;

import com.maintix.department.Department;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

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
        Instant updatedAt
) {
    public static UserDto from(User u) {
        Department d = safeDepartment(u);
        return new UserDto(
                u.getId(), u.getEmail(), u.getFullName(), u.getPhone(), u.getAvatarUrl(),
                u.getRole().name(),
                d == null ? null : d.getId(),
                d == null ? null : d.getName(),
                u.getJobTitle(), u.isActive(), u.getCreatedAt(), u.getUpdatedAt()
        );
    }

    /**
     * Safely resolve the department, tolerating calls outside a Hibernate
     * session (e.g. from JWT filters). If the lazy proxy can't be initialised
     * we return null instead of throwing a LazyInitializationException.
     */
    private static Department safeDepartment(User u) {
        try {
            return u.getDepartment();
        } catch (Exception ex) {
            return null;
        }
    }
}

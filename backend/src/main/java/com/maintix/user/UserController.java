package com.maintix.user;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import com.maintix.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "User / employee management")
public class UserController {

    private final UserService service;

    public UserController(UserService service) { this.service = service; }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "List users (paged, searchable, sortable, filterable)")
    public PageResponse<UserDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) UUID departmentId,
            @RequestParam(required = false) Boolean active
    ) {
        Page<UserDto> result = service.list(
                PageableFactory.of(page, size, sort),
                q,
                role == null || role.isBlank() ? null : User.Role.valueOf(role),
                departmentId, active
        );
        return PageResponse.of(result, service.summary());
    }

    @GetMapping("/summary")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Aggregated KPI summary across all users")
    public Map<String, Object> summary() { return service.summary(); }

    @GetMapping("/me")
    @Operation(summary = "Current user")
    public UserDto me(@AuthenticationPrincipal AuthenticatedUser principal) {
        return service.get(principal.id());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Get user by id")
    public UserDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Create user")
    public UserDto create(@Valid @RequestBody CreateUserRequest req) {
        UserDto dto = new UserDto(
                null, req.email(), req.fullName(), req.phone(), null,
                req.role(), req.departmentId(), null, req.jobTitle(),
                req.active() == null ? Boolean.TRUE : req.active(),
                null, null, null, null
        );
        return service.create(dto, req.password());
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Update user")
    public UserDto update(@PathVariable UUID id, @Valid @RequestBody UpdateUserRequest req) {
        UserDto existing = service.get(id);
        UserDto dto = new UserDto(
                existing.id(), existing.email(), req.fullName(), req.phone(),
                req.avatarUrl(), req.role(), req.departmentId(),
                existing.departmentName(), req.jobTitle(), req.active(),
                existing.createdAt(), existing.updatedAt(),
                existing.organizationId(), existing.organizationName()
        );
        return service.update(id, dto);
    }

    @PostMapping("/{id}/password")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Change password")
    public Map<String, Object> changePassword(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        service.changePassword(id, body.get("password"));
        return Map.of("ok", true);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete user")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    public record CreateUserRequest(
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 50) String password,
            @NotBlank @Size(max = 150) String fullName,
            @Size(max = 30) String phone,
            @NotBlank String role,
            UUID departmentId,
            @Size(max = 80) String jobTitle,
            Boolean active) {}

    public record UpdateUserRequest(
            @Size(max = 150) String fullName,
            @Size(max = 30) String phone,
            @Size(max = 500) String avatarUrl,
            String role,
            UUID departmentId,
            @Size(max = 80) String jobTitle,
            boolean active) {}
}

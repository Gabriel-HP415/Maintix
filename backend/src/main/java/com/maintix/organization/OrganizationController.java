package com.maintix.organization;

import com.maintix.common.NotFoundException;
import com.maintix.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/organizations")
@Tag(name = "Organizations")
@RequiredArgsConstructor
public class OrganizationController {

    private final OrganizationService service;

    @GetMapping("/current")
    @Operation(summary = "Get the current user's organization")
    public OrganizationDto getCurrent() {
        return service.getCurrentOrganization(TenantContext.getCurrentOrganizationId());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get organization by ID")
    public OrganizationDto getById(@PathVariable java.util.UUID id) {
        return service.getById(id);
    }

    @GetMapping("/by-slug/{slug}")
    @Operation(summary = "Get organization by slug (for public pages)")
    public OrganizationDto getBySlug(@PathVariable String slug) {
        return service.getBySlug(slug);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update organization details")
    public OrganizationDto update(
            @PathVariable java.util.UUID id,
            @RequestBody OrganizationDto dto) {
        // Ensure user can only update their own org
        java.util.UUID currentOrg = TenantContext.getCurrentOrganizationId();
        if (currentOrg != null && !currentOrg.equals(id)) {
            throw new NotFoundException("Organization not found");
        }
        return service.update(id, dto);
    }
}

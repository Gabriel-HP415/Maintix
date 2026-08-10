package com.maintix.equipment;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/equipment")
@Tag(name = "Equipment", description = "Asset / equipment CRUD and KPIs")
public class EquipmentController {

    private final EquipmentService service;

    public EquipmentController(EquipmentService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "List equipment (paged, searchable, sortable, filterable)")
    public PageResponse<EquipmentDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) UUID departmentId,
            @RequestParam(required = false) String criticality,
            @RequestParam(required = false) Integer healthMin,
            @RequestParam(required = false) Integer healthMax
    ) {
        Page<EquipmentDto> result = service.list(
                PageableFactory.of(page, size, sort),
                q,
                status == null || status.isBlank() ? null : Equipment.Status.valueOf(status),
                category == null || category.isBlank() ? null : Equipment.Category.valueOf(category),
                departmentId, criticality, healthMin, healthMax
        );
        return PageResponse.of(result, service.summary());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get equipment by id")
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public EquipmentDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Create equipment")
    public EquipmentDto create(@Valid @RequestBody EquipmentDto dto) { return service.create(dto); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Update equipment")
    public EquipmentDto update(@PathVariable UUID id, @Valid @RequestBody EquipmentDto dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete equipment")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    @GetMapping("/stats/summary")
    @Operation(summary = "Aggregated KPI summary across all equipment")
    public Map<String, Object> summary() { return service.summary(); }

    @GetMapping("/stats/status")
    @Operation(summary = "Counts grouped by status")
    public Map<String, Long> statusCounts() { return service.statusCounts(); }

    @GetMapping("/stats/category")
    @Operation(summary = "Counts grouped by category")
    public Map<String, Long> categoryCounts() { return service.categoryCounts(); }

    @PostMapping("/{id}/transition")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Move equipment through its lifecycle (PURCHASED→INSTALLED→RUNNING→…)")
    public EquipmentDto transition(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        Equipment.Status next = Equipment.Status.valueOf(body.get("status"));
        return service.transition(id, next);
    }
}

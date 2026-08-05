package com.maintix.inventory;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import com.maintix.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/inventory")
@Tag(name = "Inventory", description = "Spare parts catalog and stock")
public class InventoryController {

    private final InventoryService service;

    public InventoryController(InventoryService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "List parts (paged, searchable, sortable, filterable)")
    public PageResponse<InventoryPartDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false, defaultValue = "false") boolean lowStockOnly,
            @RequestParam(required = false) Integer atOrBelow
    ) {
        Page<InventoryPartDto> result = service.list(
                PageableFactory.of(page, size, sort),
                q, category, lowStockOnly, atOrBelow
        );
        return PageResponse.of(result, Map.of("lowStockCount", service.dashboardStats().get("lowStockCount")));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get part")
    public InventoryPartDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Create part")
    public InventoryPartDto create(@Valid @RequestBody InventoryPartDto dto) { return service.create(dto); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Update part")
    public InventoryPartDto update(@PathVariable UUID id, @Valid @RequestBody InventoryPartDto dto) {
        return service.update(id, dto);
    }

    @PostMapping("/{id}/adjust")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF','TECHNICIAN')")
    @Operation(summary = "Adjust stock (+/-) — writes a movement audit row")
    public InventoryPartDto adjust(@PathVariable UUID id,
                                   @RequestBody Map<String, Integer> body,
                                   @AuthenticationPrincipal AuthenticatedUser me) {
        return service.adjustStock(id, body.getOrDefault("delta", 0), me != null ? me.id() : null);
    }

    @GetMapping("/{id}/movements")
    @Operation(summary = "Stock-movement audit trail for one part")
    public PageResponse<InventoryMovementDto> movements(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return PageResponse.of(service.movements(id, PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete part")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    @GetMapping("/low-stock")
    @Operation(summary = "Parts at or below reorder point")
    public List<InventoryPartDto> lowStock() { return service.lowStock(); }

    @GetMapping("/stats")
    @Operation(summary = "Inventory dashboard stats + low stock payload")
    public Map<String, Object> stats() { return service.dashboardStats(); }
}

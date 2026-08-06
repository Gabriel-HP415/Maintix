package com.maintix.inventory;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

import com.maintix.security.AuthenticatedUser;

@RestController
@RequestMapping("/api/inventory/purchase-orders")
@Tag(name = "Inventory / Purchase Orders", description = "PO lifecycle: draft → submitted → approved → ordered → received")
@RequiredArgsConstructor
public class PurchaseOrderController {

    private final PurchaseOrderService service;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List purchase orders (paged, filterable)")
    public PageResponse<PurchaseOrderDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) UUID supplierId) {
        Page<PurchaseOrderDto> result = service.list(
                PageableFactory.of(page, size, sort),
                q, status, supplierId);
        return PageResponse.of(result, service.summary());
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get purchase order")
    public PurchaseOrderDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Create purchase order (DRAFT)")
    public PurchaseOrderDto create(@Valid @RequestBody PurchaseOrderDto dto,
                                   @AuthenticationPrincipal AuthenticatedUser me) {
        return service.create(dto, me != null ? me.id() : null);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Update a DRAFT purchase order")
    public PurchaseOrderDto update(@PathVariable UUID id, @Valid @RequestBody PurchaseOrderDto dto) {
        return service.update(id, dto);
    }

    @PostMapping("/{id}/transition")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Move PO to next status (state-machine guarded)")
    public PurchaseOrderDto transition(@PathVariable UUID id,
                                       @RequestBody Map<String, String> body,
                                       @AuthenticationPrincipal AuthenticatedUser me) {
        PurchaseOrder.Status next = PurchaseOrder.Status.valueOf(body.get("status"));
        return service.transition(id, next, me != null ? me.id() : null);
    }

    @PostMapping("/{id}/receive")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Mark PO as received — increases part stock + writes audit movements")
    public PurchaseOrderDto receive(@PathVariable UUID id,
                                    @AuthenticationPrincipal AuthenticatedUser me) {
        return service.receive(id, me != null ? me.id() : null);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','WAREHOUSE_STAFF')")
    @Operation(summary = "Delete a DRAFT or CANCELLED PO")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    @GetMapping("/summary")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "PO dashboard KPIs")
    public Map<String, Object> summary() { return service.summary(); }
}
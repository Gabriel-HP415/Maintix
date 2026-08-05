package com.maintix.workorder;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import com.maintix.security.AuthenticatedUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/work-orders")
@Tag(name = "Work Orders", description = "Maintenance work orders + Kanban board")
public class WorkOrderController {

    private final WorkOrderService service;

    public WorkOrderController(WorkOrderService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "List work orders (paged, searchable, sortable, filterable)")
    public PageResponse<WorkOrderDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) UUID equipmentId,
            @RequestParam(required = false) UUID assigneeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueTo,
            @RequestParam(required = false, defaultValue = "false") boolean overdueOnly
    ) {
        Page<WorkOrderDto> result = service.list(
                PageableFactory.of(page, size, sort),
                q,
                status == null || status.isBlank() ? null : WorkOrder.Status.valueOf(status),
                null,
                priority == null || priority.isBlank() ? null : WorkOrder.Priority.valueOf(priority),
                type == null || type.isBlank() ? null : WorkOrder.Type.valueOf(type),
                equipmentId, assigneeId, dueFrom, dueTo, overdueOnly
        );
        return PageResponse.of(result, java.util.Map.of(
                "byStatus", service.statusCounts(),
                "byPriority", service.priorityCounts()
        ));
    }

    @GetMapping("/board")
    @Operation(summary = "Full Kanban board (status -> list)")
    public Map<String, java.util.List<WorkOrderDto>> board() { return service.board(); }

    @GetMapping("/{id}")
    @Operation(summary = "Get work order")
    public WorkOrderDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN','EMPLOYEE')")
    @Operation(summary = "Create work order — including 'Report Failure' from any employee")
    public WorkOrderDto create(@Valid @RequestBody WorkOrderDto dto,
                               @AuthenticationPrincipal AuthenticatedUser me) {
        return service.create(dto, me != null ? me.id() : null);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Update work order")
    public WorkOrderDto update(@PathVariable UUID id, @Valid @RequestBody WorkOrderDto dto) {
        return service.update(id, dto);
    }

    @PostMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Move work order to a new status (Kanban drag) with state-machine guard")
    public WorkOrderDto moveStatus(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        return service.moveStatus(id, body.get("status"));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Delete work order")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    @GetMapping("/stats/status")
    @Operation(summary = "Counts by status")
    public Map<String, Long> statusCounts() { return service.statusCounts(); }

    @GetMapping("/stats/priority")
    @Operation(summary = "Counts by priority")
    public Map<String, Long> priorityCounts() { return service.priorityCounts(); }
}

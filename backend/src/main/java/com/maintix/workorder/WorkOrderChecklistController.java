package com.maintix.workorder;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.maintix.security.AuthenticatedUser;

@RestController
@RequestMapping("/api/work-orders/{workOrderId}/checklist")
@Tag(name = "Work Orders / Checklist", description = "Items the technician must tick off during repair")
@RequiredArgsConstructor
public class WorkOrderChecklistController {

    private final WorkOrderChecklistService service;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List checklist items for this work order")
    public List<WorkOrderChecklistItemDto> list(@PathVariable UUID workOrderId) {
        return service.list(workOrderId);
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Replace the entire checklist — used by Manager when creating a WO")
    public List<WorkOrderChecklistItemDto> replaceAll(@PathVariable UUID workOrderId,
                                                       @Valid @RequestBody List<WorkOrderChecklistItemDto> items) {
        return service.replaceAll(workOrderId, items);
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Add a single checklist item")
    public WorkOrderChecklistItemDto add(@PathVariable UUID workOrderId,
                                          @RequestBody Map<String, String> body) {
        return service.add(workOrderId, body.get("label"));
    }

    @PostMapping("/{itemId}/done")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Mark a checklist item done (or undo)")
    public WorkOrderChecklistItemDto setDone(@PathVariable UUID workOrderId,
                                              @PathVariable UUID itemId,
                                              @RequestBody(required = false) Map<String, Boolean> body,
                                              @AuthenticationPrincipal AuthenticatedUser me) {
        boolean done = body == null ? true : body.getOrDefault("done", true);
        return service.setDone(workOrderId, itemId, done, me != null ? me.id() : null);
    }

    @DeleteMapping("/{itemId}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Delete a checklist item")
    public Map<String, Object> delete(@PathVariable UUID workOrderId, @PathVariable UUID itemId) {
        service.delete(workOrderId, itemId);
        return Map.of("ok", true);
    }
}
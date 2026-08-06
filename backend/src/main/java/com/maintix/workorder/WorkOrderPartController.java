package com.maintix.workorder;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.maintix.security.AuthenticatedUser;

@RestController
@RequestMapping("/api/work-orders/{workOrderId}/parts")
@Tag(name = "Work Orders / Parts", description = "Spare-part consumption and returns — links Work Orders to Inventory")
@RequiredArgsConstructor
public class WorkOrderPartController {

    private final WorkOrderPartService service;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List parts consumed on this work order")
    public List<WorkOrderPartDto> list(@PathVariable UUID workOrderId) {
        return service.list(workOrderId);
    }

    @PostMapping("/consume")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Technician consumes a part — decreases stock + writes WORK_ORDER_CONSUME audit")
    public WorkOrderPartDto consume(@PathVariable UUID workOrderId,
                                    @RequestBody ConsumeRequest body,
                                    @AuthenticationPrincipal AuthenticatedUser me) {
        return service.consume(workOrderId, body.partId(), body.quantity(),
                me != null ? me.id() : null);
    }

    @PostMapping("/return")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Technician returns unused part — increases stock + writes WORK_ORDER_RETURN audit")
    public WorkOrderPartDto returnPart(@PathVariable UUID workOrderId,
                                       @RequestBody ConsumeRequest body,
                                       @AuthenticationPrincipal AuthenticatedUser me) {
        return service.returnParts(workOrderId, body.partId(), body.quantity(),
                me != null ? me.id() : null);
    }

    public record ConsumeRequest(
            @NotNull UUID partId,
            @NotNull @Min(1) Integer quantity) {}
}
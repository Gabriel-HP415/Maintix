package com.maintix.workorder;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.maintix.security.AuthenticatedUser;

@RestController
@RequestMapping("/api/work-orders/{workOrderId}/attachments")
@Tag(name = "Work Orders / Attachments", description = "Photo and document uploads tied to a work order")
@RequiredArgsConstructor
public class WorkOrderAttachmentController {

    private final WorkOrderAttachmentService service;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List attachments for this work order")
    public List<WorkOrderAttachmentDto> list(@PathVariable UUID workOrderId) {
        return service.list(workOrderId);
    }

    @PostMapping(consumes = "multipart/form-data")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN','EMPLOYEE')")
    @Operation(summary = "Upload a photo or document to a work order")
    public WorkOrderAttachmentDto upload(@PathVariable UUID workOrderId,
                                         @RequestParam("file") MultipartFile file,
                                         @RequestParam(value = "kind", required = false) String kind,
                                         @AuthenticationPrincipal AuthenticatedUser me) throws IOException {
        return service.upload(workOrderId, file, kind, me != null ? me.id() : null);
    }

    @DeleteMapping("/{attachmentId}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Delete an attachment")
    public Map<String, Object> delete(@PathVariable UUID workOrderId, @PathVariable UUID attachmentId) {
        service.delete(workOrderId, attachmentId);
        return Map.of("ok", true);
    }
}
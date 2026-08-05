package com.maintix.workorder;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.maintix.security.AuthenticatedUser;

@RestController
@RequestMapping("/api/work-orders/{workOrderId}/comments")
@Tag(name = "Work Orders / Comments", description = "Activity log / timeline on a work order")
@RequiredArgsConstructor
public class WorkOrderCommentController {

    private final WorkOrderCommentService service;

    public record CommentDto(
            UUID id,
            UUID workOrderId,
            UUID authorId,
            String authorName,
            String body,
            Instant createdAt
    ) {}

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Transactional(readOnly = true)
    @Operation(summary = "List comments in chronological order")
    public List<CommentDto> list(@PathVariable UUID workOrderId) {
        return service.list(workOrderId).stream()
                .map(c -> new CommentDto(
                        c.getId(),
                        c.getWorkOrder() != null ? c.getWorkOrder().getId() : null,
                        c.getAuthor() != null ? c.getAuthor().getId() : null,
                        c.getAuthorName(),
                        c.getBody(),
                        c.getCreatedAt()))
                .toList();
    }

    @PostMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Add a comment — used by Manager, Tech, and Employee (Report Failure notes)")
    public CommentDto add(@PathVariable UUID workOrderId,
                          @RequestBody Map<String, String> body,
                          @AuthenticationPrincipal AuthenticatedUser me) {
        WorkOrderComment c = service.add(workOrderId, body.get("body"), me != null ? me.id() : null);
        return new CommentDto(c.getId(), c.getWorkOrder().getId(),
                c.getAuthor() != null ? c.getAuthor().getId() : null,
                c.getAuthorName(), c.getBody(), c.getCreatedAt());
    }

    @DeleteMapping("/{commentId}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Delete a comment (admin / manager only)")
    public Map<String, Object> delete(@PathVariable UUID workOrderId, @PathVariable UUID commentId) {
        service.delete(commentId);
        return Map.of("ok", true);
    }
}
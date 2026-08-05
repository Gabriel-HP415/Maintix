package com.maintix.workorder;

import com.maintix.common.NotFoundException;
import com.maintix.user.User;
import com.maintix.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkOrderCommentService {

    private final WorkOrderRepository workOrders;
    private final WorkOrderCommentRepository repo;
    private final UserRepository userRepo;

    /**
     * Read inside a transaction so lazy proxies on the returned entities
     * (WorkOrder → assignee → department, etc.) can be initialised when
     * Jackson serialises the response.
     */
    @Transactional(readOnly = true)
    public List<WorkOrderComment> list(UUID workOrderId) {
        return repo.findByWorkOrder_IdOrderByCreatedAtAsc(workOrderId);
    }

    public WorkOrderComment add(UUID workOrderId, String body, UUID actorId) {
        if (body == null || body.isBlank()) throw new IllegalArgumentException("Comment body required");
        WorkOrder wo = workOrders.findById(workOrderId)
                .orElseThrow(() -> new NotFoundException("Work order not found"));
        User author = actorId != null ? userRepo.findById(actorId).orElse(null) : null;
        WorkOrderComment c = WorkOrderComment.builder()
                .workOrder(wo)
                .author(author)
                .authorName(author == null ? "Anonymous" : author.getFullName())
                .body(body)
                .build();
        return repo.save(c);
    }

    public void delete(UUID commentId) {
        if (!repo.existsById(commentId)) throw new NotFoundException("Comment not found");
        repo.deleteById(commentId);
    }
}
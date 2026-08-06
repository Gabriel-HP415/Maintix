package com.maintix.workorder;

import com.maintix.common.BadRequestException;
import com.maintix.common.NotFoundException;
import com.maintix.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class WorkOrderChecklistService {

    private final WorkOrderRepository workOrders;
    private final WorkOrderChecklistRepository repo;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public List<WorkOrderChecklistItemDto> list(UUID workOrderId) {
        return repo.findByWorkOrder_IdOrderByPositionAsc(workOrderId).stream()
                .map(WorkOrderChecklistItemDto::from)
                .toList();
    }

    public List<WorkOrderChecklistItemDto> replaceAll(UUID workOrderId, List<WorkOrderChecklistItemDto> items) {
        WorkOrder wo = workOrders.findById(workOrderId)
                .orElseThrow(() -> new NotFoundException("Work order not found"));
        repo.deleteByWorkOrder_Id(workOrderId);
        int pos = 0;
        for (WorkOrderChecklistItemDto in : items) {
            if (in.label() == null || in.label().isBlank()) continue;
            WorkOrderChecklistItem item = WorkOrderChecklistItem.builder()
                    .workOrder(wo)
                    .position(in.position() == null ? pos : in.position())
                    .label(in.label())
                    .done(in.done())
                    .doneAt(in.done() ? (in.doneAt() == null ? Instant.now() : in.doneAt()) : null)
                    .doneBy(in.done() && in.doneById() != null
                            ? userRepo.findById(in.doneById()).orElse(null) : null)
                    .build();
            repo.save(item);
            pos++;
        }
        return list(workOrderId);
    }

    public WorkOrderChecklistItemDto add(UUID workOrderId, String label) {
        if (label == null || label.isBlank()) throw new BadRequestException("Label required");
        WorkOrder wo = workOrders.findById(workOrderId)
                .orElseThrow(() -> new NotFoundException("Work order not found"));
        int nextPos = repo.findByWorkOrder_IdOrderByPositionAsc(workOrderId).stream()
                .mapToInt(WorkOrderChecklistItem::getPosition).max().orElse(-1) + 1;
        WorkOrderChecklistItem item = WorkOrderChecklistItem.builder()
                .workOrder(wo)
                .position(nextPos)
                .label(label)
                .done(false)
                .build();
        return WorkOrderChecklistItemDto.from(repo.save(item));
    }

    public WorkOrderChecklistItemDto setDone(UUID workOrderId, UUID itemId, boolean done, UUID actorId) {
        WorkOrderChecklistItem item = repo.findById(itemId)
                .orElseThrow(() -> new NotFoundException("Checklist item not found"));
        if (!item.getWorkOrder().getId().equals(workOrderId)) {
            throw new BadRequestException("Checklist item does not belong to this work order");
        }
        item.setDone(done);
        if (done) {
            item.setDoneAt(Instant.now());
            item.setDoneBy(actorId != null ? userRepo.findById(actorId).orElse(null) : null);
        } else {
            item.setDoneAt(null);
            item.setDoneBy(null);
        }
        return WorkOrderChecklistItemDto.from(repo.save(item));
    }

    public void delete(UUID workOrderId, UUID itemId) {
        WorkOrderChecklistItem item = repo.findById(itemId)
                .orElseThrow(() -> new NotFoundException("Checklist item not found"));
        if (!item.getWorkOrder().getId().equals(workOrderId)) {
            throw new BadRequestException("Checklist item does not belong to this work order");
        }
        repo.deleteById(itemId);
    }
}
package com.maintix.workorder;

import com.maintix.common.BadRequestException;
import com.maintix.common.BusinessRuleException;
import com.maintix.common.NotFoundException;
import com.maintix.inventory.InventoryPart;
import com.maintix.inventory.InventoryPartRepository;
import com.maintix.inventory.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Manages spare-part consumption and returns on a work order. Each call writes
 * an inventory_movement audit row so the stock trail is intact.
 *
 * <p>Two flows:
 * <ul>
 *   <li>{@link #consume} — technician takes parts from stock; quantity on hand
 *       decreases, {@code WORK_ORDER_CONSUME} movement row written.</li>
 *   <li>{@link #returnParts} — technician returns unused parts; quantity on
 *       hand increases, {@code WORK_ORDER_RETURN} movement row written.</li>
 * </ul>
 */
@Service
@RequiredArgsConstructor
@Transactional
public class WorkOrderPartService {

    private final WorkOrderRepository workOrders;
    private final InventoryPartRepository parts;
    private final WorkOrderPartRepository repo;
    private final InventoryService inventoryService;

    @Transactional(readOnly = true)
    public List<WorkOrderPartDto> list(UUID workOrderId) {
        return repo.findByWorkOrder_Id(workOrderId).stream()
                .map(WorkOrderPartDto::from)
                .toList();
    }

    public WorkOrderPartDto consume(UUID workOrderId, UUID partId, int quantity, UUID actorId) {
        if (quantity <= 0) throw new BadRequestException("Quantity must be > 0");
        WorkOrder wo = workOrders.findById(workOrderId)
                .orElseThrow(() -> new NotFoundException("Work order not found"));
        InventoryPart part = parts.findById(partId)
                .orElseThrow(() -> new NotFoundException("Part not found"));
        if (part.getQuantityOnHand() < quantity) {
            throw new BusinessRuleException("Insufficient stock: have " + part.getQuantityOnHand()
                    + ", need " + quantity);
        }
        part.setQuantityOnHand(part.getQuantityOnHand() - quantity);
        parts.save(part);
        inventoryService.recordMovement(part, -quantity, "WORK_ORDER_CONSUME",
                "WO " + wo.getWoNumber(), workOrderId, actorId);

        WorkOrderPart link = repo.findById(new WorkOrderPart.Pk(workOrderId, partId))
                .orElseGet(() -> WorkOrderPart.builder()
                        .workOrder(wo)
                        .part(part)
                        .unitCostSnapshot(part.getUnitCost() == null ? BigDecimal.ZERO : part.getUnitCost())
                        .build());
        link.setQuantity(link.getQuantity() + quantity);
        repo.save(link);
        return WorkOrderPartDto.from(link);
    }

    public WorkOrderPartDto returnParts(UUID workOrderId, UUID partId, int quantity, UUID actorId) {
        if (quantity <= 0) throw new BadRequestException("Quantity must be > 0");
        WorkOrderPart link = repo.findById(new WorkOrderPart.Pk(workOrderId, partId))
                .orElseThrow(() -> new NotFoundException("No parts were ever consumed from this WO"));
        if (quantity > link.getQuantity()) {
            throw new BusinessRuleException("Cannot return more than was consumed (consumed="
                    + link.getQuantity() + ", returning=" + quantity + ")");
        }
        InventoryPart part = link.getPart();
        part.setQuantityOnHand(part.getQuantityOnHand() + quantity);
        parts.save(part);
        inventoryService.recordMovement(part, quantity, "WORK_ORDER_RETURN",
                "WO return " + workOrderId, workOrderId, actorId);

        link.setQuantity(link.getQuantity() - quantity);
        if (link.getQuantity() == 0) repo.delete(link);
        else repo.save(link);
        return WorkOrderPartDto.from(link);
    }
}
package com.maintix.inventory;

import com.maintix.common.BadRequestException;
import com.maintix.common.BusinessRuleException;
import com.maintix.common.NotFoundException;
import com.maintix.user.User;
import com.maintix.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import com.maintix.common.Specs;

@Service
@RequiredArgsConstructor
@Transactional
public class PurchaseOrderService {

    private final PurchaseOrderRepository repo;
    private final SupplierRepository supplierRepo;
    private final InventoryPartRepository partRepo;
    private final InventoryService inventoryService;
    private final UserRepository userRepo;

    @Transactional(readOnly = true)
    public Page<PurchaseOrderDto> list(Pageable pageable, String q, String status, UUID supplierId) {
        Specification<PurchaseOrder> spec = Specs.and(
                Specs.ilikeAny(q, "poNumber", "notes"),
                status == null || status.isBlank() ? Specs.alwaysTrue() : Specs.eqEnum("status", PurchaseOrder.Status.valueOf(status)),
                supplierId == null ? Specs.alwaysTrue() : Specs.eq("supplier.id", supplierId)
        );
        return repo.findAll(spec, pageable).map(PurchaseOrderDto::from);
    }

    @Transactional(readOnly = true)
    public PurchaseOrderDto get(UUID id) {
        return repo.findById(id).map(PurchaseOrderDto::from)
                .orElseThrow(() -> new NotFoundException("Purchase order not found"));
    }

    public PurchaseOrderDto create(PurchaseOrderDto dto, UUID actorId) {
        if (dto.poNumber() == null || dto.poNumber().isBlank()) {
            throw new BadRequestException("PO number is required");
        }
        if (repo.existsByPoNumberIgnoreCase(dto.poNumber())) {
            throw new BusinessRuleException("PO number '" + dto.poNumber() + "' already exists");
        }
        Supplier supplier = supplierRepo.findById(dto.supplierId())
                .orElseThrow(() -> new NotFoundException("Supplier not found"));

        PurchaseOrder po = PurchaseOrder.builder()
                .poNumber(dto.poNumber().toUpperCase())
                .supplier(supplier)
                .status(PurchaseOrder.Status.DRAFT)
                .orderDate(dto.orderDate() == null ? LocalDate.now() : dto.orderDate())
                .expectedDate(dto.expectedDate())
                .receivedDate(null)
                .totalCost(BigDecimal.ZERO)
                .notes(dto.notes())
                .createdBy(actorId != null ? userRepo.findById(actorId).orElse(null) : null)
                .build();
        if (dto.lines() != null) {
            for (PurchaseOrderLineDto line : dto.lines()) addLineInternal(po, line);
        }
        recomputeTotal(po);
        return PurchaseOrderDto.from(repo.save(po));
    }

    public PurchaseOrderDto update(UUID id, PurchaseOrderDto dto) {
        PurchaseOrder po = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Purchase order not found"));
        if (po.getStatus() == PurchaseOrder.Status.RECEIVED || po.getStatus() == PurchaseOrder.Status.CANCELLED) {
            throw new BusinessRuleException("Cannot edit a " + po.getStatus() + " purchase order");
        }
        if (dto.expectedDate() != null) po.setExpectedDate(dto.expectedDate());
        if (dto.notes() != null)       po.setNotes(dto.notes());
        if (dto.lines() != null) {
            po.getLines().clear();
            for (PurchaseOrderLineDto line : dto.lines()) addLineInternal(po, line);
            recomputeTotal(po);
        }
        return PurchaseOrderDto.from(repo.save(po));
    }

    public PurchaseOrderDto transition(UUID id, PurchaseOrder.Status next, UUID actorId) {
        PurchaseOrder po = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Purchase order not found"));
        if (!po.getStatus().canTransitionTo(next)) {
            throw new BusinessRuleException("Illegal transition " + po.getStatus() + " -> " + next);
        }
        po.setStatus(next);
        if (next == PurchaseOrder.Status.APPROVED && actorId != null) {
            po.setApprovedBy(userRepo.findById(actorId).orElse(null));
        }
        return PurchaseOrderDto.from(repo.save(po));
    }

    /**
     * Mark a PO as received: bumps each line's receivedQty, increases the
     * associated part's on-hand stock, and writes an inventory_movement
     * audit row for every line so the trail is intact.
     */
    public PurchaseOrderDto receive(UUID id, UUID actorId) {
        PurchaseOrder po = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Purchase order not found"));
        if (po.getStatus() != PurchaseOrder.Status.ORDERED) {
            throw new BusinessRuleException("Only ORDERED POs can be received (was " + po.getStatus() + ")");
        }
        for (PurchaseOrderLine line : po.getLines()) {
            int qty = line.getQuantity() == null ? 0 : line.getQuantity();
            int alreadyReceived = line.getReceivedQty() == null ? 0 : line.getReceivedQty();
            int delta = qty - alreadyReceived;
            if (delta <= 0) continue;

            InventoryPart part = line.getPart();
            part.setQuantityOnHand(part.getQuantityOnHand() + delta);
            partRepo.save(part);
            inventoryService.recordMovement(part, delta, "PURCHASE_RECEIPT",
                    "PO " + po.getPoNumber(), null, actorId);

            line.setReceivedQty(qty);
        }
        po.setStatus(PurchaseOrder.Status.RECEIVED);
        po.setReceivedDate(LocalDate.now());
        return PurchaseOrderDto.from(repo.save(po));
    }

    public void delete(UUID id) {
        PurchaseOrder po = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Purchase order not found"));
        if (po.getStatus() != PurchaseOrder.Status.DRAFT && po.getStatus() != PurchaseOrder.Status.CANCELLED) {
            throw new BusinessRuleException("Only DRAFT or CANCELLED POs can be deleted");
        }
        repo.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("openCount", repo.countOpen());
        out.put("committedCost", repo.totalCommittedCost());
        out.put("recent", repo.findTop10ByOrderByOrderDateDesc()
                .stream().map(PurchaseOrderDto::from).toList());
        return out;
    }

    private void addLineInternal(PurchaseOrder po, PurchaseOrderLineDto line) {
        if (line.quantity() == null || line.quantity() <= 0) {
            throw new BadRequestException("Line quantity must be > 0");
        }
        InventoryPart part = partRepo.findById(line.partId())
                .orElseThrow(() -> new NotFoundException("Part not found"));
        BigDecimal unit = line.unitCost() == null ? BigDecimal.ZERO : line.unitCost();
        BigDecimal total = unit.multiply(BigDecimal.valueOf(line.quantity()));
        PurchaseOrderLine entity = PurchaseOrderLine.builder()
                .purchaseOrder(po)
                .part(part)
                .quantity(line.quantity())
                .unitCost(unit)
                .lineTotal(total)
                .receivedQty(0)
                .build();
        po.addLine(entity);
    }

    private void recomputeTotal(PurchaseOrder po) {
        BigDecimal sum = po.getLines().stream()
                .map(PurchaseOrderLine::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        po.setTotalCost(sum);
    }
}
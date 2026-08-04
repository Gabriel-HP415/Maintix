package com.maintix.inventory;

import com.maintix.common.BusinessRuleException;
import com.maintix.common.NotFoundException;
import com.maintix.common.Specs;
import com.maintix.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
public class InventoryService {

    private final InventoryPartRepository repo;
    private final InventoryMovementRepository movements;
    private final UserRepository userRepo;

    public InventoryService(InventoryPartRepository repo,
                            InventoryMovementRepository movements,
                            UserRepository userRepo) {
        this.repo = repo; this.movements = movements; this.userRepo = userRepo;
    }

    public InventoryPartDto create(InventoryPartDto dto) {
        if (repo.existsBySkuIgnoreCase(dto.sku())) {
            throw new BusinessRuleException("SKU '" + dto.sku() + "' is already in use");
        }
        InventoryPart p = InventoryPart.builder()
                .sku(dto.sku().toUpperCase())
                .name(dto.name()).description(dto.description())
                .category(dto.category()).unit(dto.unit() == null ? "pcs" : dto.unit())
                .quantityOnHand(dto.quantityOnHand() == null ? 0 : dto.quantityOnHand())
                .reorderPoint(dto.reorderPoint() == null ? 10 : dto.reorderPoint())
                .reorderQuantity(dto.reorderQuantity()).unitCost(dto.unitCost())
                .location(dto.location()).supplier(dto.supplier()).imageUrl(dto.imageUrl())
                .build();
        InventoryPart saved = repo.save(p);
        if (saved.getQuantityOnHand() != 0) {
            recordMovement(saved, saved.getQuantityOnHand(), "INITIAL_STOCK", "Initial seed", null, null);
        }
        return InventoryPartDto.from(saved);
    }

    public InventoryPartDto update(UUID id, InventoryPartDto dto) {
        InventoryPart p = repo.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
        if (dto.sku() != null && !dto.sku().equalsIgnoreCase(p.getSku())) {
            if (repo.existsBySkuIgnoreCaseAndIdNot(dto.sku(), id)) {
                throw new BusinessRuleException("SKU '" + dto.sku() + "' is already in use");
            }
            p.setSku(dto.sku().toUpperCase());
        }
        if (dto.name() != null) p.setName(dto.name());
        if (dto.description() != null) p.setDescription(dto.description());
        if (dto.category() != null) p.setCategory(dto.category());
        if (dto.unit() != null) p.setUnit(dto.unit());
        if (dto.quantityOnHand() != null) p.setQuantityOnHand(dto.quantityOnHand());
        if (dto.reorderPoint() != null) p.setReorderPoint(dto.reorderPoint());
        if (dto.reorderQuantity() != null) p.setReorderQuantity(dto.reorderQuantity());
        if (dto.unitCost() != null) p.setUnitCost(dto.unitCost());
        if (dto.location() != null) p.setLocation(dto.location());
        if (dto.supplier() != null) p.setSupplier(dto.supplier());
        if (dto.imageUrl() != null) p.setImageUrl(dto.imageUrl());
        return InventoryPartDto.from(repo.save(p));
    }

    public InventoryPartDto adjustStock(UUID id, int delta, UUID actorId) {
        InventoryPart p = repo.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
        int next = p.getQuantityOnHand() + delta;
        if (next < 0) throw new BusinessRuleException("Insufficient stock — cannot drop below zero");
        p.setQuantityOnHand(next);
        InventoryPart saved = repo.save(p);
        recordMovement(saved, delta, "MANUAL_ADJUST", null, null, actorId);
        return InventoryPartDto.from(saved);
    }

    @Transactional(readOnly = true)
    public InventoryPartDto get(UUID id) {
        return repo.findById(id).map(InventoryPartDto::from)
                .orElseThrow(() -> new NotFoundException("Part not found"));
    }

    @Transactional(readOnly = true)
    public Page<InventoryPartDto> list(Pageable pageable,
                                       String q,
                                       String category,
                                       Boolean lowStockOnly,
                                       Integer atOrBelow) {
        Specification<InventoryPart> spec = Specs.and(
                Specs.ilikeAny(q, "sku", "name", "description", "location", "supplier"),
                category == null || category.isBlank() ? Specs.alwaysTrue() : Specs.eq("category", category),
                atOrBelow != null ? Specs.le("quantityOnHand", atOrBelow) : Specs.alwaysTrue(),
                lowStockOnly != null && lowStockOnly
                        ? (root, query, cb) -> cb.lessThanOrEqualTo(root.get("quantityOnHand"), root.get("reorderPoint"))
                        : Specs.alwaysTrue()
        );
        return repo.findAll(spec, pageable).map(InventoryPartDto::from);
    }

    @Transactional(readOnly = true)
    public List<InventoryPartDto> lowStock() {
        return repo.findAll().stream().filter(p ->
                p.getQuantityOnHand() != null && p.getReorderPoint() != null
                        && p.getQuantityOnHand() <= p.getReorderPoint())
                .map(InventoryPartDto::from).toList();
    }

    @Transactional(readOnly = true)
    public Page<InventoryMovementDto> movements(UUID partId, Pageable pageable) {
        return movements.findByPart_IdOrderByCreatedAtDesc(partId, pageable)
                .map(InventoryMovementDto::from);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> dashboardStats() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalSkus", repo.count());
        out.put("totalUnits", repo.totalUnits());
        out.put("totalValue", repo.totalValue());
        out.put("lowStockCount", repo.lowStockCount());
        out.put("lowStockParts", lowStock());
        return out;
    }

    public void delete(UUID id) {
        if (!repo.existsById(id)) throw new NotFoundException("Part not found");
        repo.deleteById(id);
    }

    private void recordMovement(InventoryPart part, int delta, String reason, String note,
                                UUID workOrderId, UUID actorId) {
        InventoryMovement m = InventoryMovement.builder()
                .part(part).delta(delta).quantityAfter(part.getQuantityOnHand())
                .reason(reason).note(note)
                .actor(actorId != null ? userRepo.findById(actorId).orElse(null) : null)
                .build();
        movements.save(m);
    }
}

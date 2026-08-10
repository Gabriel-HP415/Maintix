package com.maintix.inventory;

import com.maintix.common.BusinessRuleException;
import com.maintix.common.NotFoundException;
import com.maintix.common.Specs;
import com.maintix.organization.OrganizationRepository;
import com.maintix.tenant.TenantContext;
import com.maintix.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
    private final OrganizationRepository orgRepo;

    public InventoryService(InventoryPartRepository repo,
                            InventoryMovementRepository movements,
                            UserRepository userRepo,
                            OrganizationRepository orgRepo) {
        this.repo = repo; this.movements = movements; this.userRepo = userRepo; this.orgRepo = orgRepo;
    }

    public InventoryPartDto create(InventoryPartDto dto) {
        UUID orgId = TenantContext.requireOrg();
        var org = orgRepo.findById(orgId)
                .orElseThrow(() -> new NotFoundException("Organization not found"));
        // Enforce SKU uniqueness within org only (allow same SKU across orgs)
        if (repo.existsBySkuIgnoreCaseAndOrganization_Id(dto.sku(), orgId)) {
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
                .organization(org)
                .build();
        InventoryPart saved = repo.save(p);
        if (saved.getQuantityOnHand() != 0) {
            recordMovement(saved, saved.getQuantityOnHand(), "INITIAL_STOCK", "Initial seed", null, null);
        }
        return InventoryPartDto.from(saved);
    }

    public InventoryPartDto update(UUID id, InventoryPartDto dto) {
        UUID orgId = TenantContext.requireOrg();
        InventoryPart p = repo.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
        ensureSameOrg(p, orgId);
        if (dto.sku() != null && !dto.sku().equalsIgnoreCase(p.getSku())) {
            if (repo.existsBySkuIgnoreCaseAndOrganization_IdAndIdNot(dto.sku(), orgId, id)) {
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
        UUID orgId = TenantContext.requireOrg();
        InventoryPart p = repo.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
        ensureSameOrg(p, orgId);
        int next = p.getQuantityOnHand() + delta;
        if (next < 0) throw new BusinessRuleException("Insufficient stock — cannot drop below zero");
        p.setQuantityOnHand(next);
        InventoryPart saved = repo.save(p);
        recordMovement(saved, delta, "MANUAL_ADJUST", null, null, actorId);
        return InventoryPartDto.from(saved);
    }

    @Transactional(readOnly = true)
    public InventoryPartDto get(UUID id) {
        UUID orgId = TenantContext.requireOrg();
        InventoryPart p = repo.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
        ensureSameOrg(p, orgId);
        return InventoryPartDto.from(p);
    }

    @Transactional(readOnly = true)
    public Page<InventoryPartDto> list(Pageable pageable,
                                       String q,
                                       String category,
                                       Boolean lowStockOnly,
                                       Integer atOrBelow) {
        UUID orgId = TenantContext.requireOrg();
        Specification<InventoryPart> spec = Specs.and(
                Specs.ilikeAny(q, "sku", "name", "description", "location", "supplier"),
                category == null || category.isBlank() ? Specs.alwaysTrue() : Specs.eq("category", category),
                atOrBelow != null ? Specs.le("quantityOnHand", atOrBelow) : Specs.alwaysTrue(),
                lowStockOnly != null && lowStockOnly
                        ? (root, query, cb) -> cb.lessThanOrEqualTo(root.get("quantityOnHand"), root.get("reorderPoint"))
                        : Specs.alwaysTrue(),
                Specs.eq("organization.id", orgId)
        );
        return repo.findAll(spec, pageable).map(InventoryPartDto::from);
    }

    @Transactional(readOnly = true)
    public List<InventoryPartDto> lowStock() {
        UUID orgId = TenantContext.requireOrg();
        return repo.findByOrganization_Id(orgId).stream().filter(p ->
                p.getQuantityOnHand() != null && p.getReorderPoint() != null
                        && p.getQuantityOnHand() <= p.getReorderPoint())
                .map(InventoryPartDto::from).toList();
    }

    @Transactional(readOnly = true)
    public Page<InventoryMovementDto> movements(UUID partId, Pageable pageable) {
        UUID orgId = TenantContext.requireOrg();
        // Validate part belongs to org
        InventoryPart p = repo.findById(partId).orElseThrow(() -> new NotFoundException("Part not found"));
        ensureSameOrg(p, orgId);
        return movements.findByPart_IdOrderByCreatedAtDesc(partId, pageable)
                .map(InventoryMovementDto::from);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> dashboardStats() {
        UUID orgId = TenantContext.requireOrg();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("totalSkus", repo.countByOrganization_Id(orgId));
        out.put("totalUnits", repo.totalUnitsInOrg(orgId));
        out.put("totalValue", repo.totalValueInOrg(orgId));
        out.put("lowStockCount", repo.lowStockCountInOrg(orgId));
        out.put("lowStockParts", lowStock());
        return out;
    }

    public void delete(UUID id) {
        UUID orgId = TenantContext.requireOrg();
        InventoryPart p = repo.findById(id).orElseThrow(() -> new NotFoundException("Part not found"));
        ensureSameOrg(p, orgId);
        repo.delete(p);
    }

    public void recordMovement(InventoryPart part, int delta, String reason, String note,
                                UUID workOrderId, UUID actorId) {
        UUID orgId = TenantContext.getCurrentOrganizationId();
        var org = orgId != null ? orgRepo.findById(orgId).orElse(null) : null;
        InventoryMovement m = InventoryMovement.builder()
                .part(part).delta(delta).quantityAfter(part.getQuantityOnHand())
                .reason(reason).note(note)
                .organization(org)
                .actor(actorId != null ? userRepo.findById(actorId).orElse(null) : null)
                .build();
        movements.save(m);
    }

    private void ensureSameOrg(InventoryPart p, UUID orgId) {
        if (p.getOrganization() == null || !p.getOrganization().getId().equals(orgId)) {
            throw new NotFoundException("Part not found");
        }
    }
}

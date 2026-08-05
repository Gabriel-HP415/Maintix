package com.maintix.equipment;

import com.maintix.common.NotFoundException;
import com.maintix.department.DepartmentRepository;
import com.maintix.common.BusinessRuleException;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static com.maintix.common.Specs.*;

@Service
@Transactional
public class EquipmentService {

    private final EquipmentRepository repo;
    private final DepartmentRepository deptRepo;

    public EquipmentService(EquipmentRepository repo, DepartmentRepository deptRepo) {
        this.repo = repo;
        this.deptRepo = deptRepo;
    }

    public EquipmentDto create(EquipmentDto dto) {
        if (repo.existsByAssetTagIgnoreCase(dto.assetTag())) {
            throw new BusinessRuleException("Asset tag '" + dto.assetTag() + "' is already in use");
        }
        Equipment e = Equipment.builder()
                .assetTag(dto.assetTag())
                .name(dto.name())
                .manufacturer(dto.manufacturer())
                .model(dto.model())
                .serialNumber(dto.serialNumber())
                .category(dto.category() != null ? Equipment.Category.valueOf(dto.category()) : null)
                .status(dto.status() == null ? Equipment.Status.RUNNING : Equipment.Status.valueOf(dto.status()))
                .department(dto.departmentId() != null ? deptRepo.findById(dto.departmentId())
                        .orElseThrow(() -> new NotFoundException("Department not found")) : null)
                .location(dto.location())
                .installedAt(dto.installedAt())
                .warrantyExpiresAt(dto.warrantyExpiresAt())
                .lastMaintenanceAt(dto.lastMaintenanceAt())
                .nextMaintenanceAt(dto.nextMaintenanceAt())
                .healthScore(dto.healthScore() == null ? 100 : dto.healthScore())
                .criticality(dto.criticality())
                .purchaseCost(dto.purchaseCost())
                .imageUrl(dto.imageUrl())
                .notes(dto.notes())
                .build();
        return EquipmentDto.from(repo.save(e));
    }

    @CacheEvict(value = "equipment", key = "#id")
    public EquipmentDto update(UUID id, EquipmentDto dto) {
        Equipment e = repo.findById(id).orElseThrow(() -> new NotFoundException("Equipment not found"));
        if (dto.assetTag() != null && !dto.assetTag().equalsIgnoreCase(e.getAssetTag())) {
            if (repo.existsByAssetTagIgnoreCase(dto.assetTag())) {
                throw new BusinessRuleException("Asset tag '" + dto.assetTag() + "' is already in use");
            }
            e.setAssetTag(dto.assetTag());
        }
        if (dto.name() != null) e.setName(dto.name());
        if (dto.manufacturer() != null) e.setManufacturer(dto.manufacturer());
        if (dto.model() != null) e.setModel(dto.model());
        if (dto.serialNumber() != null) e.setSerialNumber(dto.serialNumber());
        if (dto.category() != null) e.setCategory(Equipment.Category.valueOf(dto.category()));
        if (dto.status() != null) e.setStatus(Equipment.Status.valueOf(dto.status()));
        if (dto.departmentId() != null) e.setDepartment(
                deptRepo.findById(dto.departmentId())
                        .orElseThrow(() -> new NotFoundException("Department not found")));
        if (dto.location() != null) e.setLocation(dto.location());
        if (dto.installedAt() != null) e.setInstalledAt(dto.installedAt());
        if (dto.warrantyExpiresAt() != null) e.setWarrantyExpiresAt(dto.warrantyExpiresAt());
        if (dto.lastMaintenanceAt() != null) e.setLastMaintenanceAt(dto.lastMaintenanceAt());
        if (dto.nextMaintenanceAt() != null) e.setNextMaintenanceAt(dto.nextMaintenanceAt());
        if (dto.healthScore() != null) e.setHealthScore(dto.healthScore());
        if (dto.criticality() != null) e.setCriticality(dto.criticality());
        if (dto.purchaseCost() != null) e.setPurchaseCost(dto.purchaseCost());
        if (dto.imageUrl() != null) e.setImageUrl(dto.imageUrl());
        if (dto.notes() != null) e.setNotes(dto.notes());
        return EquipmentDto.from(repo.save(e));
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "equipment", key = "#id")
    public EquipmentDto get(UUID id) {
        return repo.findById(id).map(EquipmentDto::from)
                .orElseThrow(() -> new NotFoundException("Equipment not found"));
    }

    @Transactional(readOnly = true)
    public Page<EquipmentDto> list(Pageable pageable,
                                   String q,
                                   Equipment.Status status,
                                   Equipment.Category category,
                                   UUID departmentId,
                                   String criticality,
                                   Integer healthMin,
                                   Integer healthMax) {
        Specification<Equipment> spec = and(
                ilikeAny(q, "assetTag", "name", "manufacturer", "model", "serialNumber", "location", "notes"),
                eqEnum("status", status),
                eqEnum("category", category),
                eq("department.id", departmentId),
                eq("criticality", criticality),
                ge("healthScore", healthMin),
                le("healthScore", healthMax)
        );
        Page<Equipment> page = repo.findAll(spec, pageable);
        return page.map(EquipmentDto::from);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (Object[] o : repo.countByStatus()) {
            byStatus.put(((Equipment.Status) o[0]).name(), (Long) o[1]);
        }
        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (Object[] o : repo.countByCategory()) {
            if (o[0] != null) byCategory.put(((Equipment.Category) o[0]).name(), (Long) o[1]);
        }
        return Map.of(
                "total", repo.count(),
                "byStatus", byStatus,
                "byCategory", byCategory
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Long> statusCounts() {
        Map<String, Long> out = new LinkedHashMap<>();
        for (Object[] o : repo.countByStatus()) out.put(((Equipment.Status) o[0]).name(), (Long) o[1]);
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Long> categoryCounts() {
        Map<String, Long> out = new LinkedHashMap<>();
        for (Object[] o : repo.countByCategory()) {
            if (o[0] != null) out.put(((Equipment.Category) o[0]).name(), (Long) o[1]);
        }
        return out;
    }

    public void delete(UUID id) {
        if (!repo.existsById(id)) throw new NotFoundException("Equipment not found");
        repo.deleteById(id);
    }

    /**
     * Move an asset through its lifecycle (PURCHASED → INSTALLED → RUNNING →
     * MAINTENANCE → REPAIR → INACTIVE → DISPOSED). Returns the previous
     * status so callers can show the timeline. Guarded by {@link
     * Equipment.Status#canTransitionTo} to keep the chain sane.
     */
    @CacheEvict(value = "equipment", key = "#id")
    public EquipmentDto transition(UUID id, Equipment.Status next) {
        Equipment e = repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Equipment not found"));
        Equipment.Status current = e.getStatus();
        if (current == next) return EquipmentDto.from(e);
        if (!current.canTransitionTo(next)) {
            throw new BusinessRuleException("Illegal equipment transition " + current + " -> " + next);
        }
        e.setStatus(next);
        return EquipmentDto.from(repo.save(e));
    }
}

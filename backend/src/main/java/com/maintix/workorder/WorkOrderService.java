package com.maintix.workorder;

import com.maintix.common.BusinessRuleException;
import com.maintix.common.NotFoundException;
import com.maintix.common.PageableFactory;
import com.maintix.equipment.EquipmentRepository;
import com.maintix.organization.OrganizationRepository;
import com.maintix.realtime.RealtimeNotifier;
import com.maintix.settings.AppSettingRepository;
import com.maintix.tenant.TenantContext;
import com.maintix.user.UserRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static com.maintix.common.Specs.*;

@Service
@Transactional
public class WorkOrderService {

    private final WorkOrderRepository repo;
    private final EquipmentRepository equipRepo;
    private final UserRepository userRepo;
    private final OrganizationRepository orgRepo;
    private final RealtimeNotifier notifier;
    private final AppSettingRepository settings;

    public WorkOrderService(WorkOrderRepository repo, EquipmentRepository equipRepo,
                            UserRepository userRepo, OrganizationRepository orgRepo,
                            RealtimeNotifier notifier, AppSettingRepository settings) {
        this.repo = repo; this.equipRepo = equipRepo; this.userRepo = userRepo;
        this.orgRepo = orgRepo; this.notifier = notifier; this.settings = settings;
    }

    public WorkOrderDto create(WorkOrderDto dto, UUID reporterId) {
        UUID orgId = TenantContext.requireOrg();
        var org = orgRepo.findById(orgId)
                .orElseThrow(() -> new NotFoundException("Organization not found"));

        // Validate equipment belongs to same org
        if (dto.equipmentId() != null) {
            var eq = equipRepo.findById(dto.equipmentId())
                    .orElseThrow(() -> new NotFoundException("Equipment not found"));
            if (!eq.getOrganization().getId().equals(orgId)) {
                throw new NotFoundException("Equipment not found");
            }
        }

        WorkOrder w = WorkOrder.builder()
                .woNumber(dto.woNumber() != null && !dto.woNumber().isBlank() ? dto.woNumber() : generateWoNumber())
                .title(dto.title())
                .description(dto.description())
                .status(dto.status() == null ? WorkOrder.Status.BACKLOG : WorkOrder.Status.valueOf(dto.status()))
                .priority(dto.priority() == null ? WorkOrder.Priority.MEDIUM : WorkOrder.Priority.valueOf(dto.priority()))
                .type(dto.type() == null ? WorkOrder.Type.CORRECTIVE : WorkOrder.Type.valueOf(dto.type()))
                .organization(org)
                .equipment(dto.equipmentId() != null ? equipRepo.findById(dto.equipmentId())
                        .orElseThrow(() -> new NotFoundException("Equipment not found")) : null)
                .assignee(dto.assigneeId() != null ? userRepo.findById(dto.assigneeId())
                        .orElseThrow(() -> new NotFoundException("Assignee not found")) : null)
                .reporter(reporterId != null ? userRepo.findById(reporterId).orElse(null) : null)
                .dueDate(dto.dueDate())
                .estimatedHours(dto.estimatedHours())
                .cost(dto.cost())
                .build();
        WorkOrder saved = repo.save(w);
        notifier.workOrderChanged(saved, "created");
        return WorkOrderDto.from(saved);
    }

    @CacheEvict(value = "workorder", key = "#id")
    public WorkOrderDto update(UUID id, WorkOrderDto dto) {
        UUID orgId = TenantContext.requireOrg();
        WorkOrder w = repo.findById(id).orElseThrow(() -> new NotFoundException("Work order not found"));
        ensureSameOrg(w, orgId);

        if (dto.title() != null) w.setTitle(dto.title());
        if (dto.description() != null) w.setDescription(dto.description());
        if (dto.status() != null) {
            WorkOrder.Status newStatus = WorkOrder.Status.valueOf(dto.status());
            if (!WorkOrderTransitions.isAllowed(w.getStatus(), newStatus)) {
                throw new BusinessRuleException(
                        "Illegal status transition: " + w.getStatus() + " → " + newStatus);
            }
            if (newStatus == WorkOrder.Status.IN_PROGRESS && w.getStartedAt() == null) {
                w.setStartedAt(Instant.now());
            }
            if (newStatus == WorkOrder.Status.DONE && w.getCompletedAt() == null) {
                w.setCompletedAt(Instant.now());
                if (w.getActualHours() == null) w.setActualHours(0d);
            }
            w.setStatus(newStatus);
        }
        if (dto.priority() != null) w.setPriority(WorkOrder.Priority.valueOf(dto.priority()));
        if (dto.type() != null) w.setType(WorkOrder.Type.valueOf(dto.type()));
        if (dto.equipmentId() != null) {
            var eq = equipRepo.findById(dto.equipmentId())
                    .orElseThrow(() -> new NotFoundException("Equipment not found"));
            if (!eq.getOrganization().getId().equals(orgId)) throw new NotFoundException("Equipment not found");
            w.setEquipment(eq);
        }
        if (dto.assigneeId() != null) w.setAssignee(
                userRepo.findById(dto.assigneeId()).orElseThrow(() -> new NotFoundException("Assignee not found")));
        if (dto.dueDate() != null) w.setDueDate(dto.dueDate());
        if (dto.estimatedHours() != null) w.setEstimatedHours(dto.estimatedHours());
        if (dto.actualHours() != null) w.setActualHours(dto.actualHours());
        if (dto.cost() != null) w.setCost(dto.cost());
        WorkOrder saved = repo.save(w);
        notifier.workOrderChanged(saved, "updated");
        return WorkOrderDto.from(saved);
    }

    public WorkOrderDto moveStatus(UUID id, String newStatus) {
        UUID orgId = TenantContext.requireOrg();
        WorkOrder w = repo.findById(id).orElseThrow(() -> new NotFoundException("Work order not found"));
        ensureSameOrg(w, orgId);
        if (newStatus == null || newStatus.isBlank()) throw new BusinessRuleException("Missing status");
        WorkOrder.Status target = WorkOrder.Status.valueOf(newStatus);
        if (!WorkOrderTransitions.isAllowed(w.getStatus(), target)) {
            throw new BusinessRuleException(
                    "Illegal status transition: " + w.getStatus() + " → " + target);
        }
        w.setStatus(target);
        if (target == WorkOrder.Status.IN_PROGRESS && w.getStartedAt() == null) w.setStartedAt(Instant.now());
        if (target == WorkOrder.Status.DONE && w.getCompletedAt() == null) {
            w.setCompletedAt(Instant.now());
            if (w.getActualHours() == null) w.setActualHours(0d);
        }
        WorkOrder saved = repo.save(w);
        notifier.workOrderChanged(saved, "status-changed");
        return WorkOrderDto.from(saved);
    }

    @Transactional(readOnly = true)
    public WorkOrderDto get(UUID id) {
        UUID orgId = TenantContext.requireOrg();
        WorkOrder w = repo.findById(id).orElseThrow(() -> new NotFoundException("Work order not found"));
        ensureSameOrg(w, orgId);
        return WorkOrderDto.from(w);
    }

    @Transactional(readOnly = true)
    public Page<WorkOrderDto> list(Pageable pageable,
                                   String q,
                                   WorkOrder.Status status,
                                   WorkOrder.Status[] statuses,
                                   WorkOrder.Priority priority,
                                   WorkOrder.Type type,
                                   UUID equipmentId,
                                   UUID assigneeId,
                                   LocalDate dueFrom,
                                   LocalDate dueTo,
                                   Boolean overdueOnly) {
        UUID orgId = TenantContext.requireOrg();
        Specification<WorkOrder> spec = and(
                ilikeAny(q, "woNumber", "title", "description"),
                eqEnum("status", status),
                statuses != null && statuses.length > 0
                        ? (root, query, cb) -> root.get("status").in(java.util.Arrays.asList(statuses))
                        : alwaysTrue(),
                eqEnum("priority", priority),
                eqEnum("type", type),
                eq("equipment.id", equipmentId),
                eq("assignee.id", assigneeId),
                between("dueDate", dueFrom, dueTo),
                overdueOnly != null && overdueOnly
                        ? (root, query, cb) -> cb.and(
                                cb.lessThan(root.get("dueDate"), LocalDate.now()),
                                cb.notEqual(root.get("status"), WorkOrder.Status.DONE),
                                cb.notEqual(root.get("status"), WorkOrder.Status.CANCELLED))
                        : alwaysTrue(),
                eq("organization.id", orgId)  // <-- TENANT FILTER
        );
        Page<WorkOrder> page = repo.findAll(spec, pageable);
        return page.map(WorkOrderDto::from);
    }

    @Transactional(readOnly = true)
    public Map<String, java.util.List<WorkOrderDto>> board() {
        UUID orgId = TenantContext.requireOrg();
        Map<String, java.util.List<WorkOrderDto>> result = new LinkedHashMap<>();
        for (WorkOrder.Status s : WorkOrder.Status.values()) {
            result.put(s.name(), repo.findByStatusAndOrganization_Id(s, orgId).stream()
                    .map(WorkOrderDto::from).toList());
        }
        return result;
    }

    @Transactional(readOnly = true)
    public Map<String, Long> statusCounts() {
        UUID orgId = TenantContext.requireOrg();
        Map<String, Long> out = new LinkedHashMap<>();
        for (Object[] o : repo.countByStatusInOrg(orgId)) {
            out.put(((WorkOrder.Status) o[0]).name(), (Long) o[1]);
        }
        return out;
    }

    @Transactional(readOnly = true)
    public Map<String, Long> priorityCounts() {
        UUID orgId = TenantContext.requireOrg();
        Map<String, Long> out = new LinkedHashMap<>();
        for (Object[] o : repo.countByPriorityInOrg(orgId)) {
            out.put(((WorkOrder.Priority) o[0]).name(), (Long) o[1]);
        }
        return out;
    }

    public void delete(UUID id) {
        UUID orgId = TenantContext.requireOrg();
        WorkOrder w = repo.findById(id).orElseThrow(() -> new NotFoundException("Work order not found"));
        ensureSameOrg(w, orgId);
        repo.delete(w);
    }

    private void ensureSameOrg(WorkOrder w, UUID orgId) {
        if (w.getOrganization() == null || !w.getOrganization().getId().equals(orgId)) {
            throw new NotFoundException("Work order not found");
        }
    }

    private String generateWoNumber() {
        String prefix = settings.getOrInit().getWorkOrderNumberPrefix();
        return prefix + "-" + System.currentTimeMillis();
    }
}
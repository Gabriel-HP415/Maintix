package com.maintix.department;

import com.maintix.common.BusinessRuleException;
import com.maintix.common.NotFoundException;
import com.maintix.common.PageableFactory;
import com.maintix.common.Specs;
import com.maintix.equipment.EquipmentRepository;
import com.maintix.organization.OrganizationRepository;
import com.maintix.tenant.TenantContext;
import com.maintix.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class DepartmentService {

    private final DepartmentRepository repo;
    private final UserRepository userRepo;
    private final EquipmentRepository equipmentRepo;
    private final OrganizationRepository orgRepo;

    public DepartmentService(DepartmentRepository repo, UserRepository userRepo,
                             EquipmentRepository equipmentRepo, OrganizationRepository orgRepo) {
        this.repo = repo; this.userRepo = userRepo; this.equipmentRepo = equipmentRepo; this.orgRepo = orgRepo;
    }

    public DepartmentDto create(DepartmentDto dto) {
        UUID orgId = TenantContext.requireOrg();
        var org = orgRepo.findById(orgId)
                .orElseThrow(() -> new NotFoundException("Organization not found"));
        if (dto.name() == null || dto.name().isBlank()) throw new BusinessRuleException("Department name is required");
        UUID parentId = dto.parentId();
        if (parentId != null) {
            Department parent = repo.findById(parentId)
                    .orElseThrow(() -> new NotFoundException("Parent department not found"));
            ensureSameOrg(parent, orgId);
            if (repo.existsByNameIgnoreCaseAndOrganization_IdAndParent_Id(dto.name().trim(), orgId, parentId)) {
                throw new BusinessRuleException("A department with this name already exists under the same parent");
            }
        } else if (repo.existsByNameIgnoreCaseAndOrganization_IdAndParent_IsNull(dto.name().trim(), orgId)) {
            throw new BusinessRuleException("A department with this name already exists at the root");
        }
        Department parent = parentId != null ? repo.findById(parentId)
                .orElseThrow(() -> new NotFoundException("Parent department not found")) : null;
        Department d = Department.builder()
                .name(dto.name().trim())
                .description(dto.description())
                .location(dto.location())
                .parent(parent)
                .organization(org)
                .managerId(dto.managerId())
                .employeeCount(dto.employeeCount() == null ? 0 : dto.employeeCount())
                .equipmentCount(dto.equipmentCount() == null ? 0 : dto.equipmentCount())
                .icon(dto.icon())
                .build();
        return DepartmentDto.from(repo.save(d));
    }

    public DepartmentDto update(UUID id, DepartmentDto dto) {
        UUID orgId = TenantContext.requireOrg();
        Department d = repo.findById(id).orElseThrow(() -> new NotFoundException("Department not found"));
        ensureSameOrg(d, orgId);
        if (dto.parentId() != null && dto.parentId().equals(id)) {
            throw new BusinessRuleException("Department cannot be its own parent");
        }
        if (dto.parentId() != null) {
            if (isDescendant(dto.parentId(), id)) {
                throw new BusinessRuleException("Cannot move a department under one of its descendants");
            }
            d.setParent(repo.findById(dto.parentId()).orElseThrow(() -> new NotFoundException("Parent not found")));
        } else if (dto.parentId() == null && dto.name() != null) {
            d.setParent(null);
        }
        if (dto.name() != null) d.setName(dto.name());
        if (dto.description() != null) d.setDescription(dto.description());
        if (dto.location() != null) d.setLocation(dto.location());
        if (dto.managerId() != null) d.setManagerId(dto.managerId());
        if (dto.employeeCount() != null) d.setEmployeeCount(dto.employeeCount());
        if (dto.equipmentCount() != null) d.setEquipmentCount(dto.equipmentCount());
        if (dto.icon() != null) d.setIcon(dto.icon());
        return DepartmentDto.from(repo.save(d));
    }

    @Transactional(readOnly = true)
    public DepartmentDto get(UUID id) {
        UUID orgId = TenantContext.requireOrg();
        Department d = repo.findById(id).orElseThrow(() -> new NotFoundException("Department not found"));
        ensureSameOrg(d, orgId);
        return DepartmentDto.from(d);
    }

    @Transactional(readOnly = true)
    public List<DepartmentDto> list() {
        UUID orgId = TenantContext.requireOrg();
        return repo.findByOrganization_Id(orgId).stream().map(DepartmentDto::from).toList();
    }

    @Transactional(readOnly = true)
    public Page<DepartmentDto> pageList(Pageable pageable, String q) {
        UUID orgId = TenantContext.requireOrg();
        Specification<Department> spec = Specs.and(
                Specs.ilikeAny(q, "name", "description", "location", "icon"),
                Specs.eq("organization.id", orgId)
        );
        return repo.findAll(spec, pageable).map(DepartmentDto::from);
    }

    @Transactional(readOnly = true)
    public List<DepartmentDto.TreeNode> tree() {
        UUID orgId = TenantContext.requireOrg();
        List<Department> all = repo.findByOrganization_Id(orgId);
        Map<UUID, List<Department>> childrenByParent = all.stream()
                .filter(d -> d.getParent() != null)
                .collect(Collectors.groupingBy(d -> d.getParent().getId()));
        return all.stream()
                .filter(d -> d.getParent() == null)
                .map(d -> toNode(d, childrenByParent))
                .toList();
    }

    public void delete(UUID id) {
        UUID orgId = TenantContext.requireOrg();
        Department d = repo.findById(id).orElseThrow(() -> new NotFoundException("Department not found"));
        ensureSameOrg(d, orgId);
        long kids = repo.countByParent_Id(id);
        if (kids > 0) throw new BusinessRuleException("Department has child departments");
        long members = userRepo.findByDepartment_Id(id).size();
        if (members > 0) throw new BusinessRuleException("Department has assigned employees");
        repo.delete(d);
    }

    public void recomputeCounts(UUID deptId) {
        UUID orgId = TenantContext.requireOrg();
        Department d = repo.findById(deptId).orElseThrow(() -> new NotFoundException("Department not found"));
        ensureSameOrg(d, orgId);
        d.setEmployeeCount(userRepo.findByDepartment_Id(deptId).size());
        d.setEquipmentCount((int) equipmentRepo.countByDepartment_Id(deptId));
        repo.save(d);
    }

    private DepartmentDto.TreeNode toNode(Department d, Map<UUID, List<Department>> map) {
        List<DepartmentDto.TreeNode> children = map.getOrDefault(d.getId(), List.of()).stream()
                .map(c -> toNode(c, map))
                .toList();
        return new DepartmentDto.TreeNode(DepartmentDto.from(d), children);
    }

    private boolean isDescendant(UUID candidate, UUID ancestor) {
        Department c = repo.findById(candidate).orElse(null);
        if (c == null || c.getParent() == null) return false;
        if (c.getParent().getId().equals(ancestor)) return true;
        return isDescendant(c.getParent().getId(), ancestor);
    }

    private void ensureSameOrg(Department d, UUID orgId) {
        if (d.getOrganization() == null || !d.getOrganization().getId().equals(orgId)) {
            throw new NotFoundException("Department not found");
        }
    }
}
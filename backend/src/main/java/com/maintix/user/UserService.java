package com.maintix.user;

import com.maintix.common.BadRequestException;
import com.maintix.common.NotFoundException;
import com.maintix.common.Specs;
import com.maintix.department.DepartmentRepository;
import com.maintix.organization.Organization;
import com.maintix.organization.OrganizationRepository;
import com.maintix.tenant.TenantContext;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
public class UserService {

    private final UserRepository repo;
    private final DepartmentRepository deptRepo;
    private final OrganizationRepository orgRepo;
    private final PasswordEncoder encoder;

    public UserService(UserRepository repo, DepartmentRepository deptRepo,
                       OrganizationRepository orgRepo, PasswordEncoder encoder) {
        this.repo = repo; this.deptRepo = deptRepo; this.orgRepo = orgRepo; this.encoder = encoder;
    }

    /**
     * Creates a new user. The organization is inherited from the current tenant
     * context if not explicitly provided. Use this for self-registration flows
     * where the admin sets the org separately.
     */
    public UserDto create(UserDto dto, String rawPassword, UUID organizationId) {
        if (rawPassword == null || rawPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        if (repo.existsByEmailIgnoreCase(dto.email())) {
            throw new BadRequestException("Email already in use");
        }
        // Resolve organization — prefer explicit ID, else fall back to current tenant
        Organization org = null;
        if (organizationId != null) {
            org = orgRepo.findById(organizationId)
                    .orElseThrow(() -> new BadRequestException("Organization not found"));
        } else {
            UUID currentOrgId = TenantContext.getCurrentOrganizationId();
            if (currentOrgId != null) {
                org = orgRepo.findById(currentOrgId).orElse(null);
            }
        }
        if (org == null) {
            throw new BadRequestException("Organization is required");
        }
        User u = User.builder()
                .email(dto.email().toLowerCase())
                .passwordHash(encoder.encode(rawPassword))
                .fullName(dto.fullName())
                .phone(dto.phone())
                .avatarUrl(dto.avatarUrl())
                .role(User.Role.valueOf(dto.role()))
                .department(dto.departmentId() != null ? deptRepo.findById(dto.departmentId()).orElse(null) : null)
                .organization(org)
                .jobTitle(dto.jobTitle())
                .active(dto.active())
                .build();
        return UserDto.from(repo.save(u));
    }

    /**
     * Overload for backward-compatible create (uses current tenant org).
     */
    public UserDto create(UserDto dto, String rawPassword) {
        return create(dto, rawPassword, null);
    }

    @CacheEvict(value = "user", key = "#id")
    public UserDto update(UUID id, UserDto dto) {
        User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User not found"));

        // Enforce tenant isolation: can only update users in own org
        UUID currentOrg = TenantContext.getCurrentOrganizationId();
        if (currentOrg != null && u.getOrganization() != null
                && !currentOrg.equals(u.getOrganization().getId())) {
            throw new NotFoundException("User not found");
        }

        if (dto.email() != null && !dto.email().equalsIgnoreCase(u.getEmail())) {
            if (repo.existsByEmailIgnoreCaseAndIdNot(dto.email(), id)) {
                throw new BadRequestException("Email already in use");
            }
            u.setEmail(dto.email().toLowerCase());
        }
        if (dto.fullName() != null) u.setFullName(dto.fullName());
        if (dto.phone() != null) u.setPhone(dto.phone());
        if (dto.avatarUrl() != null) u.setAvatarUrl(dto.avatarUrl());
        if (dto.role() != null) u.setRole(User.Role.valueOf(dto.role()));
        if (dto.departmentId() != null) u.setDepartment(
                deptRepo.findById(dto.departmentId()).orElseThrow(() -> new NotFoundException("Department not found")));
        if (dto.jobTitle() != null) u.setJobTitle(dto.jobTitle());
        u.setActive(dto.active());
        return UserDto.from(repo.save(u));
    }

    @Transactional(readOnly = true)
    @Cacheable(value = "user", key = "#id")
    public UserDto get(UUID id) {
        User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
        // Tenant isolation on reads
        UUID currentOrg = TenantContext.getCurrentOrganizationId();
        if (currentOrg != null && u.getOrganization() != null
                && !currentOrg.equals(u.getOrganization().getId())) {
            throw new NotFoundException("User not found");
        }
        return UserDto.from(u);
    }

    @Transactional(readOnly = true)
    public Page<UserDto> list(Pageable pageable,
                              String q,
                              User.Role role,
                              UUID departmentId,
                              Boolean active) {
        UUID orgId = TenantContext.getCurrentOrganizationId();
        Specification<User> spec = Specs.and(
                orgId != null ? Specs.eq("organization.id", orgId) : Specs.alwaysTrue(),
                Specs.ilikeAny(q, "fullName", "email", "jobTitle", "phone"),
                role == null ? Specs.alwaysTrue() : Specs.eqEnum("role", role),
                departmentId == null ? Specs.alwaysTrue() : Specs.eq("department.id", departmentId),
                active == null ? Specs.alwaysTrue() : Specs.eq("active", active)
        );
        Page<User> page = repo.findAll(spec, pageable);
        return page.map(UserDto::from);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> summary() {
        UUID orgId = TenantContext.requireOrg();
        Specification<User> inOrg = Specs.eq("organization.id", orgId);
        Map<User.Role, Long> byRole = new LinkedHashMap<>();
        for (User.Role r : User.Role.values()) byRole.put(r, 0L);
        repo.findAll(inOrg).forEach(u -> byRole.merge(u.getRole(), 1L, Long::sum));
        long active = repo.findAll(inOrg).stream().filter(User::isActive).count();
        return Map.of(
                "total", repo.count(inOrg),
                "active", active,
                "byRole", byRole
        );
    }

    public void delete(UUID id) {
        User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
        UUID currentOrg = TenantContext.getCurrentOrganizationId();
        if (currentOrg != null && u.getOrganization() != null
                && !currentOrg.equals(u.getOrganization().getId())) {
            throw new NotFoundException("User not found");
        }
        repo.deleteById(id);
    }

    public void changePassword(UUID id, String newPassword) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
        UUID currentOrg = TenantContext.getCurrentOrganizationId();
        if (currentOrg != null && u.getOrganization() != null
                && !currentOrg.equals(u.getOrganization().getId())) {
            throw new NotFoundException("User not found");
        }
        u.setPasswordHash(encoder.encode(newPassword));
        repo.save(u);
    }
}

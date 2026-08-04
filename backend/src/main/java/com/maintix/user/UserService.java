package com.maintix.user;

import com.maintix.common.BadRequestException;
import com.maintix.common.NotFoundException;
import com.maintix.common.Specs;
import com.maintix.department.DepartmentRepository;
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
    private final PasswordEncoder encoder;

    public UserService(UserRepository repo, DepartmentRepository deptRepo, PasswordEncoder encoder) {
        this.repo = repo; this.deptRepo = deptRepo; this.encoder = encoder;
    }

    public UserDto create(UserDto dto, String rawPassword) {
        if (rawPassword == null || rawPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        if (repo.existsByEmailIgnoreCase(dto.email())) {
            throw new BadRequestException("Email already in use");
        }
        User u = User.builder()
                .email(dto.email().toLowerCase())
                .passwordHash(encoder.encode(rawPassword))
                .fullName(dto.fullName())
                .phone(dto.phone())
                .avatarUrl(dto.avatarUrl())
                .role(User.Role.valueOf(dto.role()))
                .department(dto.departmentId() != null ? deptRepo.findById(dto.departmentId()).orElse(null) : null)
                .jobTitle(dto.jobTitle())
                .active(dto.active())
                .build();
        return UserDto.from(repo.save(u));
    }

    @CacheEvict(value = "user", key = "#id")
    public UserDto update(UUID id, UserDto dto) {
        User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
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
        return repo.findById(id).map(UserDto::from)
                .orElseThrow(() -> new NotFoundException("User not found"));
    }

    @Transactional(readOnly = true)
    public Page<UserDto> list(Pageable pageable,
                              String q,
                              User.Role role,
                              UUID departmentId,
                              Boolean active) {
        Specification<User> spec = Specs.and(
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
        Map<User.Role, Long> byRole = new LinkedHashMap<>();
        for (User.Role r : User.Role.values()) byRole.put(r, 0L);
        repo.findAll().forEach(u -> byRole.merge(u.getRole(), 1L, Long::sum));
        long active = repo.findAll().stream().filter(User::isActive).count();
        return Map.of(
                "total", repo.count(),
                "active", active,
                "byRole", byRole
        );
    }

    public void delete(UUID id) {
        if (!repo.existsById(id)) throw new NotFoundException("User not found");
        repo.deleteById(id);
    }

    public void changePassword(UUID id, String newPassword) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new BadRequestException("Password must be at least 6 characters");
        }
        User u = repo.findById(id).orElseThrow(() -> new NotFoundException("User not found"));
        u.setPasswordHash(encoder.encode(newPassword));
        repo.save(u);
    }
}

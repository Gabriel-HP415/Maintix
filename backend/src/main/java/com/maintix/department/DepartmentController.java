package com.maintix.department;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import com.maintix.user.UserDto;
import com.maintix.user.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/departments")
@Tag(name = "Departments", description = "Department tree management")
public class DepartmentController {

    private final DepartmentService service;
    private final UserRepository userRepo;

    public DepartmentController(DepartmentService service, UserRepository userRepo) {
        this.service = service; this.userRepo = userRepo;
    }

    @GetMapping
    @Operation(summary = "List all departments (flat)")
    public List<DepartmentDto> list() { return service.list(); }

    @GetMapping("/page")
    @Operation(summary = "Departments (paged, searchable)")
    public PageResponse<DepartmentDto> page(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q
    ) {
        Page<DepartmentDto> result = service.pageList(PageableFactory.of(page, size, sort), q);
        return PageResponse.of(result);
    }

    @GetMapping("/tree")
    @Operation(summary = "Department tree")
    public List<DepartmentDto.TreeNode> tree() { return service.tree(); }

    @GetMapping("/{id}")
    @Operation(summary = "Get department")
    public DepartmentDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Create department")
    public DepartmentDto create(@Valid @RequestBody DepartmentDto dto) { return service.create(dto); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Update department")
    public DepartmentDto update(@PathVariable UUID id, @Valid @RequestBody DepartmentDto dto) {
        return service.update(id, dto);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete department (blocked while children/members exist)")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }

    @GetMapping("/{id}/members")
    @Operation(summary = "Members of department")
    public List<UserDto> members(@PathVariable UUID id) {
        return userRepo.findByDepartment_Id(id).stream().map(UserDto::from).toList();
    }
}

package com.maintix.pm;

import com.maintix.common.PageResponse;
import com.maintix.common.PageableFactory;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/pm")
@Tag(name = "Preventive Maintenance", description = "PM schedule, calendar, completion hooks")
public class PmController {

    private final PmService service;

    public PmController(PmService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "List PM schedules (paged, searchable, sortable, filterable)")
    public PageResponse<PmScheduleDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String frequency,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) UUID equipmentId,
            @RequestParam(required = false) UUID assigneeId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dueTo
    ) {
        Page<PmScheduleDto> result = service.list(
                PageableFactory.of(page, size, sort),
                q,
                frequency == null || frequency.isBlank() ? null : PmSchedule.Frequency.valueOf(frequency),
                active, equipmentId, assigneeId, dueFrom, dueTo
        );
        return PageResponse.of(result, service.upcoming());
    }

    @GetMapping("/calendar")
    @Operation(summary = "PMs due within a date range (calendar)")
    public List<PmScheduleDto> calendar(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.between(from, to);
    }

    @GetMapping("/upcoming")
    @Operation(summary = "Counts of upcoming PMs")
    public Map<String, Object> upcoming() { return service.upcoming(); }

    @GetMapping("/{id}")
    @Operation(summary = "Get schedule")
    public PmScheduleDto get(@PathVariable UUID id) { return service.get(id); }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Create schedule")
    public PmScheduleDto create(@Valid @RequestBody PmScheduleDto dto) { return service.create(dto); }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    @Operation(summary = "Update schedule")
    public PmScheduleDto update(@PathVariable UUID id, @Valid @RequestBody PmScheduleDto dto) {
        return service.update(id, dto);
    }

    @PostMapping("/{id}/done")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','TECHNICIAN')")
    @Operation(summary = "Mark PM completed — rolls forward nextDueAt by frequency")
    public PmScheduleDto markDone(@PathVariable UUID id) { return service.markDone(id, LocalDate.now()); }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Delete schedule")
    public Map<String, Object> delete(@PathVariable UUID id) {
        service.delete(id);
        return Map.of("ok", true);
    }
}

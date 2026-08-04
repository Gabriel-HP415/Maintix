package com.maintix.pm;

import com.maintix.common.NotFoundException;
import com.maintix.common.Specs;
import com.maintix.equipment.EquipmentRepository;
import com.maintix.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional
public class PmService {

    private final PmScheduleRepository repo;
    private final EquipmentRepository equipRepo;
    private final UserRepository userRepo;

    public PmService(PmScheduleRepository repo, EquipmentRepository equipRepo, UserRepository userRepo) {
        this.repo = repo; this.equipRepo = equipRepo; this.userRepo = userRepo;
    }

    public PmScheduleDto create(PmScheduleDto dto) {
        PmSchedule p = PmSchedule.builder()
                .title(dto.title())
                .description(dto.description())
                .equipment(equipRepo.findById(dto.equipmentId())
                        .orElseThrow(() -> new NotFoundException("Equipment not found")))
                .assignee(dto.assigneeId() != null ? userRepo.findById(dto.assigneeId()).orElse(null) : null)
                .frequency(dto.frequency() == null ? PmSchedule.Frequency.MONTHLY : PmSchedule.Frequency.valueOf(dto.frequency()))
                .nextDueAt(dto.nextDueAt())
                .lastDoneAt(dto.lastDoneAt())
                .estimatedHours(dto.estimatedHours())
                .active(dto.active())
                .build();
        return PmScheduleDto.from(repo.save(p));
    }

    public PmScheduleDto update(UUID id, PmScheduleDto dto) {
        PmSchedule p = repo.findById(id).orElseThrow(() -> new NotFoundException("Schedule not found"));
        if (dto.title() != null) p.setTitle(dto.title());
        if (dto.description() != null) p.setDescription(dto.description());
        if (dto.equipmentId() != null) p.setEquipment(
                equipRepo.findById(dto.equipmentId()).orElseThrow(() -> new NotFoundException("Equipment not found")));
        if (dto.assigneeId() != null) p.setAssignee(
                userRepo.findById(dto.assigneeId()).orElseThrow(() -> new NotFoundException("Assignee not found")));
        if (dto.frequency() != null) p.setFrequency(PmSchedule.Frequency.valueOf(dto.frequency()));
        if (dto.nextDueAt() != null) p.setNextDueAt(dto.nextDueAt());
        if (dto.lastDoneAt() != null) p.setLastDoneAt(dto.lastDoneAt());
        if (dto.estimatedHours() != null) p.setEstimatedHours(dto.estimatedHours());
        p.setActive(dto.active());
        return PmScheduleDto.from(repo.save(p));
    }

    /**
     * Mark a schedule as completed now. Rolls forward {@code nextDueAt} based
     * on the configured frequency. This is what the "Done" button on a PM
     * card in the calendar calls.
     */
    public PmScheduleDto markDone(UUID id, LocalDate performedAt) {
        PmSchedule p = repo.findById(id).orElseThrow(() -> new NotFoundException("Schedule not found"));
        LocalDate today = performedAt == null ? LocalDate.now() : performedAt;
        p.setLastDoneAt(today);
        p.setNextDueAt(rollForward(today, p.getFrequency()));
        return PmScheduleDto.from(repo.save(p));
    }

    static LocalDate rollForward(LocalDate from, PmSchedule.Frequency f) {
        return switch (f) {
            case DAILY -> from.plusDays(1);
            case WEEKLY -> from.plusWeeks(1);
            case MONTHLY -> from.plusMonths(1);
            case QUARTERLY -> from.plusMonths(3);
            case SEMI_ANNUAL -> from.plusMonths(6);
            case ANNUAL -> from.plusYears(1);
        };
    }

    @Transactional(readOnly = true)
    public PmScheduleDto get(UUID id) {
        return repo.findById(id).map(PmScheduleDto::from)
                .orElseThrow(() -> new NotFoundException("Schedule not found"));
    }

    @Transactional(readOnly = true)
    public Page<PmScheduleDto> list(Pageable pageable,
                                    String q,
                                    PmSchedule.Frequency frequency,
                                    Boolean active,
                                    UUID equipmentId,
                                    UUID assigneeId,
                                    LocalDate dueFrom,
                                    LocalDate dueTo) {
        Specification<PmSchedule> spec = Specs.and(
                Specs.ilikeAny(q, "title", "description", "equipment.name", "equipment.assetTag"),
                frequency == null ? Specs.alwaysTrue() : Specs.eqEnum("frequency", frequency),
                active == null ? Specs.alwaysTrue() : Specs.eq("active", active),
                equipmentId == null ? Specs.alwaysTrue() : Specs.eq("equipment.id", equipmentId),
                assigneeId == null ? Specs.alwaysTrue() : Specs.eq("assignee.id", assigneeId),
                Specs.between("nextDueAt", dueFrom, dueTo)
        );
        return repo.findAll(spec, pageable).map(PmScheduleDto::from);
    }

    @Transactional(readOnly = true)
    public List<PmScheduleDto> between(LocalDate from, LocalDate to) {
        return repo.findByNextDueAtBetween(from, to).stream().map(PmScheduleDto::from).toList();
    }

    public void delete(UUID id) {
        if (!repo.existsById(id)) throw new NotFoundException("Schedule not found");
        repo.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> upcoming() {
        LocalDate today = LocalDate.now();
        LocalDate week = today.plusDays(7);
        LocalDate month = today.plusMonths(1);
        var all = repo.findByActiveTrue();
        long dueWeek = all.stream().filter(p -> p.getNextDueAt() != null && !p.getNextDueAt().isAfter(week)).count();
        long dueMonth = all.stream().filter(p -> p.getNextDueAt() != null && !p.getNextDueAt().isAfter(month)).count();
        long overdue = all.stream().filter(p -> p.getNextDueAt() != null && p.getNextDueAt().isBefore(today)).count();
        return Map.of("dueThisWeek", dueWeek, "dueThisMonth", dueMonth, "overdue", overdue);
    }
}

package com.maintix.pm;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface PmScheduleRepository extends JpaRepository<PmSchedule, UUID>,
                                             JpaSpecificationExecutor<PmSchedule> {

    List<PmSchedule> findByNextDueAtBetween(LocalDate from, LocalDate to);
    List<PmSchedule> findByActiveTrue();
    long countByNextDueAtLessThanEqualAndActiveTrue(LocalDate date);
}

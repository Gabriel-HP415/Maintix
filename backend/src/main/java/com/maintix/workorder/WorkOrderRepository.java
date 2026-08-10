package com.maintix.workorder;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, UUID>,
                                           JpaSpecificationExecutor<WorkOrder> {

    List<WorkOrder> findByStatus(WorkOrder.Status status);
    long countByStatus(WorkOrder.Status status);

    List<WorkOrder> findByStatusAndOrganization_Id(WorkOrder.Status status, UUID organizationId);
    long countByOrganization_Id(UUID organizationId);

    @Query("select w.status, count(w) from WorkOrder w where w.organization.id = :orgId group by w.status")
    List<Object[]> countByStatusInOrg(UUID orgId);

    @Query("select w.priority, count(w) from WorkOrder w where w.organization.id = :orgId group by w.priority")
    List<Object[]> countByPriorityInOrg(UUID orgId);

    /** Work orders whose equipment id is in the list (used by equipment detail). */
    List<WorkOrder> findByEquipment_IdInOrderByCreatedAtDesc(List<UUID> equipmentIds, Pageable pageable);

    @Query("select count(w) from WorkOrder w where w.assignee.id = :userId and w.status = :status")
    long countByAssigneeAndStatus(UUID userId, WorkOrder.Status status);

    @Query("select w from WorkOrder w where w.assignee.id = :userId order by w.createdAt desc")
    List<WorkOrder> recentByAssignee(UUID userId, Pageable pageable);

    /**
     * Mean-time-to-repair (hours) and mean-time-between-failures (hours), computed
     * over the last {@code days} of completed work orders. Native query because
     * Hibernate cannot map a Duration subtraction to Postgres EXTRACT(EPOCH FROM …).
     */
    @Query(value = """
            select coalesce(avg(extract(epoch from (completed_at - created_at)) / 3600.0), 0) as mttr,
                   coalesce(avg(extract(epoch from (started_at  - created_at)) / 3600.0), 0) as mtbf,
                   count(*)                                                   as cnt
            from work_orders
            where completed_at is not null and completed_at >= ?1
            """, nativeQuery = true)
    Object[] mttrAndCount(Instant since);

    @Query(value = """
            select coalesce(sum(extract(epoch from (completed_at - created_at)) / 60.0), 0)
            from work_orders
            where completed_at is not null and completed_at >= ?1
            """, nativeQuery = true)
    Double downtimeMinutesSince(Instant since);
}

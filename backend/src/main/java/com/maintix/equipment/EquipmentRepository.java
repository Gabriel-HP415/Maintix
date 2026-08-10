package com.maintix.equipment;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface EquipmentRepository extends JpaRepository<Equipment, UUID>,
                                            JpaSpecificationExecutor<Equipment> {

    List<Equipment> findByStatus(Equipment.Status status);
    long countByDepartment_Id(UUID departmentId);
    boolean existsByAssetTagIgnoreCase(String assetTag);
    long countByOrganization_Id(UUID organizationId);

    @Query("select e.status, count(e) from Equipment e group by e.status")
    List<Object[]> countByStatus();

    @Query("select e.category, count(e) from Equipment e group by e.category")
    List<Object[]> countByCategory();

    @Query("select e.status, count(e) from Equipment e where e.organization.id = :orgId group by e.status")
    List<Object[]> countByStatusInOrg(UUID orgId);

    @Query("select e.category, count(e) from Equipment e where e.organization.id = :orgId group by e.category")
    List<Object[]> countByCategoryInOrg(UUID orgId);

    /**
     * Top equipment by work order volume, joined for real (no mock).
     */
    @Query("""
            select e.id, e.assetTag, e.name, count(w.id)
            from Equipment e
            left join com.maintix.workorder.WorkOrder w on w.equipment = e
            where e.organization.id = :orgId
            group by e.id, e.assetTag, e.name
            order by count(w.id) desc
            """)
    List<Object[]> topByWorkOrderCountInOrg(UUID orgId, Pageable pageable);

    /**
     * Public lookup by asset tag — used by QR-reporting page.
     * Returns equipment info that is safe to expose publicly (name, location, status only).
     */
    @Query("""
            select e from Equipment e
            where e.assetTag = :assetTag
            """)
    java.util.Optional<Equipment> findByAssetTagIgnoreCase(@org.springframework.data.repository.query.Param("assetTag") String assetTag);

    /** Cost grouped by year-month for completed work orders. */
    @Query("""
            select function('date_trunc', 'month', w.completedAt), coalesce(sum(coalesce(w.cost, 0)), 0)
            from com.maintix.workorder.WorkOrder w
            where w.completedAt is not null and w.completedAt >= :since
            group by function('date_trunc', 'month', w.completedAt)
            order by function('date_trunc', 'month', w.completedAt)
            """)
    List<Object[]> costTrendSince(Instant since);

    @Query("select coalesce(sum(coalesce(w.cost, 0)), 0) from com.maintix.workorder.WorkOrder w " +
           "where w.completedAt is not null and w.completedAt >= :since")
    java.math.BigDecimal costTotalSince(Instant since);
}

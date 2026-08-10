package com.maintix.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface InventoryPartRepository extends JpaRepository<InventoryPart, UUID>,
                                                JpaSpecificationExecutor<InventoryPart> {

    List<InventoryPart> findByQuantityOnHandLessThanEqual(Integer threshold);
    List<InventoryPart> findByOrganization_Id(UUID organizationId);
    boolean existsBySkuIgnoreCaseAndOrganization_Id(String sku, UUID organizationId);
    boolean existsBySkuIgnoreCaseAndOrganization_IdAndIdNot(String sku, UUID organizationId, UUID id);

    List<InventoryPart> findByCategoryIgnoreCase(String category);

    long countByOrganization_Id(UUID organizationId);

    @Query("select coalesce(sum(coalesce(p.unitCost, 0) * p.quantityOnHand), 0) from InventoryPart p where p.organization.id = :orgId")
    java.math.BigDecimal totalValueInOrg(UUID orgId);

    @Query("select coalesce(sum(p.quantityOnHand), 0) from InventoryPart p where p.organization.id = :orgId")
    long totalUnitsInOrg(UUID orgId);

    @Query("select count(p) from InventoryPart p where p.organization.id = :orgId and p.quantityOnHand <= p.reorderPoint")
    long lowStockCountInOrg(UUID orgId);
}

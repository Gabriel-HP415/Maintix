package com.maintix.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface InventoryPartRepository extends JpaRepository<InventoryPart, UUID>,
                                                JpaSpecificationExecutor<InventoryPart> {

    List<InventoryPart> findByQuantityOnHandLessThanEqual(Integer threshold);
    boolean existsBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCaseAndIdNot(String sku, UUID id);

    List<InventoryPart> findByCategoryIgnoreCase(String category);

    @Query("select coalesce(sum(coalesce(p.unitCost, 0) * p.quantityOnHand), 0) from InventoryPart p")
    java.math.BigDecimal totalValue();

    @Query("select coalesce(sum(p.quantityOnHand), 0) from InventoryPart p")
    long totalUnits();

    @Query("select count(p) from InventoryPart p where p.quantityOnHand <= p.reorderPoint")
    long lowStockCount();
}

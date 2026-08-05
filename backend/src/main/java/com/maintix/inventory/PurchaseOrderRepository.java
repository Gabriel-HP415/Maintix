package com.maintix.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public interface PurchaseOrderRepository
        extends JpaRepository<PurchaseOrder, UUID>, JpaSpecificationExecutor<PurchaseOrder> {
    boolean existsByPoNumberIgnoreCase(String poNumber);

    @Query("SELECT COUNT(p) FROM PurchaseOrder p WHERE p.status NOT IN ('RECEIVED','CANCELLED')")
    long countOpen();

    @Query("SELECT COALESCE(SUM(p.totalCost), 0) FROM PurchaseOrder p WHERE p.status IN ('APPROVED','ORDERED','RECEIVED')")
    BigDecimal totalCommittedCost();

    List<PurchaseOrder> findTop10ByOrderByOrderDateDesc();
}
package com.maintix.workorder;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface WorkOrderChecklistRepository extends JpaRepository<WorkOrderChecklistItem, UUID> {
    List<WorkOrderChecklistItem> findByWorkOrder_IdOrderByPositionAsc(UUID workOrderId);
    void deleteByWorkOrder_Id(UUID workOrderId);
}
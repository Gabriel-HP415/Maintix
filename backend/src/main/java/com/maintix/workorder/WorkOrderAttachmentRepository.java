package com.maintix.workorder;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface WorkOrderAttachmentRepository extends JpaRepository<WorkOrderAttachment, UUID> {
    List<WorkOrderAttachment> findByWorkOrder_IdOrderByCreatedAtDesc(UUID workOrderId);
}
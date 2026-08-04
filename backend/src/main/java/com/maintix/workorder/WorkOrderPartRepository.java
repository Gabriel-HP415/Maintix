package com.maintix.workorder;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface WorkOrderPartRepository extends JpaRepository<WorkOrderPart, WorkOrderPart.Pk> {
    List<WorkOrderPart> findByWorkOrder_Id(java.util.UUID id);
}

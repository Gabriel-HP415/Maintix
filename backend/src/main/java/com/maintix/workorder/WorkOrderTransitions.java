package com.maintix.workorder;

import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * Single source of truth for which work-order status transitions are legal.
 * Prevents a Kanban drag from ending in a logically impossible state.
 */
public final class WorkOrderTransitions {

    private WorkOrderTransitions() {}

    private static final Map<WorkOrder.Status, Set<WorkOrder.Status>> ALLOWED = Map.of(
            WorkOrder.Status.BACKLOG,     EnumSet.of(WorkOrder.Status.SCHEDULED, WorkOrder.Status.IN_PROGRESS, WorkOrder.Status.CANCELLED),
            WorkOrder.Status.SCHEDULED,   EnumSet.of(WorkOrder.Status.IN_PROGRESS, WorkOrder.Status.BACKLOG, WorkOrder.Status.CANCELLED),
            WorkOrder.Status.IN_PROGRESS, EnumSet.of(WorkOrder.Status.REVIEW, WorkOrder.Status.BACKLOG, WorkOrder.Status.CANCELLED),
            WorkOrder.Status.REVIEW,      EnumSet.of(WorkOrder.Status.DONE, WorkOrder.Status.IN_PROGRESS, WorkOrder.Status.CANCELLED),
            WorkOrder.Status.DONE,        EnumSet.noneOf(WorkOrder.Status.class),
            WorkOrder.Status.CANCELLED,   EnumSet.of(WorkOrder.Status.BACKLOG)
    );

    public static boolean isAllowed(WorkOrder.Status from, WorkOrder.Status to) {
        if (from == to) return true;
        Set<WorkOrder.Status> next = ALLOWED.getOrDefault(from, Set.of());
        return next.contains(to);
    }
}

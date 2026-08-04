package com.maintix.workorder;

import com.maintix.inventory.InventoryPart;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "work_order_parts")
@IdClass(WorkOrderPart.Pk.class)
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class WorkOrderPart {
    @Id
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "work_order_id", nullable = false)
    private WorkOrder workOrder;

    @Id
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "part_id", nullable = false)
    private InventoryPart part;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "unit_cost_snapshot", precision = 12, scale = 2)
    private BigDecimal unitCostSnapshot;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class Pk implements Serializable {
        private UUID workOrder;
        private UUID part;
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Pk pk)) return false;
            return Objects.equals(workOrder, pk.workOrder) && Objects.equals(part, pk.part);
        }
        @Override public int hashCode() { return Objects.hash(workOrder, part); }
    }
}

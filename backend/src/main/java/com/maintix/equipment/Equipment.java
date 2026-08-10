package com.maintix.equipment;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.maintix.department.Department;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import jakarta.persistence.Version;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "equipment", indexes = {
    @Index(name = "idx_equip_status", columnList = "status"),
    @Index(name = "idx_equip_dept", columnList = "department_id"),
    @Index(name = "idx_equip_serial", columnList = "serial_number", unique = true),
    @Index(name = "idx_equip_org", columnList = "organization_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Equipment {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "asset_tag", nullable = false, length = 50, unique = true)
    private String assetTag;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 100)
    private String manufacturer;

    @Column(length = 100)
    private String model;

    @Column(name = "serial_number", length = 100)
    private String serialNumber;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private Category category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    /**
     * The organization this equipment belongs to (tenant isolation).
     * Hidden from JSON to avoid serializing lazy proxies in single-item endpoints.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id", nullable = false)
    @JsonIgnore
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private com.maintix.organization.Organization organization;

    @Column(length = 150)
    private String location;

    @Column(name = "installed_at")
    private LocalDate installedAt;

    @Column(name = "warranty_expires_at")
    private LocalDate warrantyExpiresAt;

    @Column(name = "last_maintenance_at")
    private LocalDate lastMaintenanceAt;

    @Column(name = "next_maintenance_at")
    private LocalDate nextMaintenanceAt;

    @Column(name = "health_score")
    private Integer healthScore;

    @Column(name = "criticality", length = 20)
    private String criticality;

    @Column(name = "purchase_cost", precision = 14, scale = 2)
    private BigDecimal purchaseCost;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(length = 2000)
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /**
     * Lifecycle status aligned with the spec in tongquanduandanglam.txt:
     * <pre>
     *   Purchase → Installed → Running → Maintenance → Repair → Inactive → Disposed
     * </pre>
     * {@link #BROKEN} is kept for legacy data — a failed unit awaiting repair.
     */
    public enum Status {
        PURCHASED, INSTALLED, RUNNING, MAINTENANCE, REPAIR, INACTIVE, DISPOSED, BROKEN;

        public boolean canTransitionTo(Status next) {
            return switch (this) {
                case PURCHASED   -> next == INSTALLED    || next == DISPOSED;
                case INSTALLED   -> next == RUNNING      || next == MAINTENANCE || next == BROKEN || next == DISPOSED;
                case RUNNING     -> next == MAINTENANCE  || next == BROKEN      || next == INACTIVE || next == REPAIR || next == DISPOSED;
                case MAINTENANCE -> next == RUNNING      || next == REPAIR      || next == BROKEN || next == DISPOSED;
                case REPAIR      -> next == RUNNING      || next == BROKEN      || next == DISPOSED;
                case BROKEN      -> next == REPAIR       || next == DISPOSED    || next == MAINTENANCE;
                case INACTIVE    -> next == RUNNING      || next == MAINTENANCE || next == DISPOSED;
                case DISPOSED    -> false;
            };
        }
    }
    public enum Category { MECHANICAL, ELECTRICAL, HYDRAULIC, PNEUMATIC, ELECTRONIC, OTHER }
}
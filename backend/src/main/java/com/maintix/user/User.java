package com.maintix.user;

import com.maintix.department.Department;
import com.maintix.organization.Organization;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users", indexes = {
    @Index(name = "idx_users_email", columnList = "email", unique = true),
    @Index(name = "idx_users_dept", columnList = "department_id"),
    @Index(name = "idx_users_org", columnList = "organization_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "full_name", nullable = false, length = 150)
    private String fullName;

    @Column(length = 30)
    private String phone;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "department_id")
    private Department department;

    /**
     * The organization this user belongs to.
     * Every user must have exactly one organization (tenant isolation).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id", nullable = false)
    private Organization organization;

    @Column(name = "job_title", length = 80)
    private String jobTitle;

    @Column(nullable = false)
    private boolean active;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /**
     * Five-role RBAC model aligned with the business workflow.
     * <ul>
     *   <li>{@link #ADMIN}            — Super Admin: system config, user/role management, backup, audit log.</li>
     *   <li>{@link #MANAGER}          — Maintenance Manager: equipment CRUD, assign technicians, approve work.</li>
     *   <li>{@link #TECHNICIAN}       — Field technician: receive WO, update progress, upload photos, log time/parts.</li>
     *   <li>{@link #WAREHOUSE_STAFF}  — Warehouse: stock in/out, suppliers, purchase orders, inventory check.</li>
     *   <li>{@link #EMPLOYEE}         — Floor employee: only "Report Failure". No dashboard, no assignment.</li>
     * </ul>
     */
    public enum Role { ADMIN, MANAGER, TECHNICIAN, WAREHOUSE_STAFF, EMPLOYEE }
}
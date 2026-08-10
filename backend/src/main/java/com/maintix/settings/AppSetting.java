package com.maintix.settings;

import com.maintix.organization.Organization;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "app_settings")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AppSetting {
    @Id
    @Column(name = "id")
    @Builder.Default
    private Boolean singleton = Boolean.TRUE;

    /**
     * The organization this settings row belongs to. Each organization has
     * its own settings row (we still keep the singleton-row constraint for
     * the default org's row but allow other orgs to insert).
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    @Column(name = "org_name", nullable = false, length = 150)
    @Builder.Default
    private String orgName = "Maintix Industries";

    @Column(name = "admin_email", length = 150)
    private String adminEmail;

    @Column(nullable = false, length = 60)
    @Builder.Default
    private String timezone = "Asia/Ho_Chi_Minh";

    @Column(nullable = false, length = 20)
    @Builder.Default
    private String locale = "en-US";

    @Column(name = "smtp_host", length = 200)
    private String smtpHost;

    @Column(name = "smtp_port")
    private Integer smtpPort;

    @Column(name = "smtp_username", length = 150)
    private String smtpUsername;

    @Column(name = "smtp_password", length = 150)
    private String smtpPassword;

    @Column(name = "smtp_tls", nullable = false)
    @Builder.Default
    private boolean smtpTls = true;

    @Column(name = "storage_provider", nullable = false, length = 20)
    @Builder.Default
    private String storageProvider = "minio";

    @Column(name = "storage_bucket", nullable = false, length = 100)
    @Builder.Default
    private String storageBucket = "maintix-files";

    @Column(name = "storage_endpoint", length = 300)
    private String storageEndpoint;

    @Column(name = "audit_log_retention_days", nullable = false)
    @Builder.Default
    private Integer auditLogRetentionDays = 90;

    @Column(name = "work_order_number_prefix", nullable = false, length = 10)
    @Builder.Default
    private String workOrderNumberPrefix = "WO";

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}

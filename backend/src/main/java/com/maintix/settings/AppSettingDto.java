package com.maintix.settings;

import java.time.Instant;

public record AppSettingDto(
        String orgName,
        String adminEmail,
        String timezone,
        String locale,
        String smtpHost,
        Integer smtpPort,
        String smtpUsername,
        String smtpPassword,
        Boolean smtpTls,
        String storageProvider,
        String storageBucket,
        String storageEndpoint,
        Integer auditLogRetentionDays,
        String workOrderNumberPrefix,
        Instant updatedAt
) {
    public static AppSettingDto from(AppSetting s) {
        return new AppSettingDto(
                s.getOrgName(), s.getAdminEmail(), s.getTimezone(), s.getLocale(),
                s.getSmtpHost(), s.getSmtpPort(), s.getSmtpUsername(), s.getSmtpPassword(), s.isSmtpTls(),
                s.getStorageProvider(), s.getStorageBucket(), s.getStorageEndpoint(),
                s.getAuditLogRetentionDays(), s.getWorkOrderNumberPrefix(),
                s.getUpdatedAt()
        );
    }

    public static AppSetting defaults() {
        return AppSetting.builder().singleton(true).build();
    }
}

package com.maintix.settings;

import com.maintix.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AppSettingService {

    private final AppSettingRepository repo;

    public AppSettingService(AppSettingRepository repo) { this.repo = repo; }

    @Transactional(readOnly = true)
    public AppSettingDto get() {
        return AppSettingDto.from(repo.getOrInit());
    }

    public AppSettingDto update(AppSettingDto dto) {
        AppSetting s = repo.getOrInit();
        if (dto.orgName() != null && !dto.orgName().isBlank()) s.setOrgName(dto.orgName());
        if (dto.adminEmail() != null) s.setAdminEmail(dto.adminEmail());
        if (dto.timezone() != null && !dto.timezone().isBlank()) s.setTimezone(dto.timezone());
        if (dto.locale() != null && !dto.locale().isBlank()) s.setLocale(dto.locale());
        if (dto.smtpHost() != null) s.setSmtpHost(dto.smtpHost());
        if (dto.smtpPort() != null) s.setSmtpPort(dto.smtpPort());
        if (dto.smtpUsername() != null) s.setSmtpUsername(dto.smtpUsername());
        if (dto.smtpPassword() != null) s.setSmtpPassword(dto.smtpPassword());
        if (dto.smtpTls() != null) s.setSmtpTls(dto.smtpTls());
        if (dto.storageProvider() != null && !dto.storageProvider().isBlank()) s.setStorageProvider(dto.storageProvider());
        if (dto.storageBucket() != null && !dto.storageBucket().isBlank()) s.setStorageBucket(dto.storageBucket());
        if (dto.storageEndpoint() != null) s.setStorageEndpoint(dto.storageEndpoint());
        if (dto.auditLogRetentionDays() != null) s.setAuditLogRetentionDays(dto.auditLogRetentionDays());
        if (dto.workOrderNumberPrefix() != null && !dto.workOrderNumberPrefix().isBlank()) s.setWorkOrderNumberPrefix(dto.workOrderNumberPrefix());
        return AppSettingDto.from(repo.save(s));
    }
}

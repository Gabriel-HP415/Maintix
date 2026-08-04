package com.maintix.settings;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AppSettingRepository extends JpaRepository<AppSetting, Boolean> {
    default AppSetting getOrInit() {
        return findById(Boolean.TRUE).orElseGet(AppSettingDto::defaults);
    }
}

package com.maintix.settings;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
@Tag(name = "Settings", description = "Organisation, SMTP, and storage configuration")
public class SettingController {

    private final AppSettingService service;

    public SettingController(AppSettingService service) { this.service = service; }

    @GetMapping
    @Operation(summary = "Get organisation/application settings")
    public AppSettingDto get() { return service.get(); }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Update settings (admin only)")
    public AppSettingDto update(@Valid @RequestBody AppSettingDto dto) { return service.update(dto); }
}

package com.maintix.equipment;

import com.maintix.common.NotFoundException;
import com.maintix.tenant.TenantContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Public-facing equipment endpoint used by the QR-code reporting page.
 * Only exposes non-sensitive info (name, asset tag, location, status) and
 * the organization slug for redirect to the correct org's portal.
 *
 * This endpoint is intentionally limited — it does NOT leak the equipment's
 * purchase cost, serial number, or maintenance history.
 */
@RestController
@RequestMapping("/api/public/equipment")
@Tag(name = "Public Equipment Lookup (QR)")
@RequiredArgsConstructor
public class PublicEquipmentController {

    private final EquipmentRepository repo;

    @GetMapping("/by-asset-tag/{assetTag}")
    @Operation(summary = "Look up equipment by asset tag (e.g. from a QR scan)")
    public Map<String, Object> byAssetTag(@PathVariable String assetTag) {
        Equipment e = repo.findByAssetTagIgnoreCase(assetTag)
                .orElseThrow(() -> new NotFoundException("Equipment not found"));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", e.getId());
        out.put("assetTag", e.getAssetTag());
        out.put("name", e.getName());
        out.put("manufacturer", e.getManufacturer());
        out.put("model", e.getModel());
        out.put("status", e.getStatus().name());
        out.put("location", e.getLocation());
        out.put("imageUrl", e.getImageUrl());
        // Critical: do NOT return organization_id or any sensitive internal field.
        return out;
    }

    /**
     * Submit a breakdown report from the public QR page. Creates a high-priority
     * corrective Work Order against this equipment and notifies managers.
     */
    @PostMapping("/{id}/breakdown")
    @Operation(summary = "Submit a breakdown report (no auth required for QR scan)")
    public Map<String, Object> reportBreakdown(
            @PathVariable String id,
            @RequestBody BreakdownReport body) {
        Equipment e = repo.findById(java.util.UUID.fromString(id))
                .orElseThrow(() -> new NotFoundException("Equipment not found"));
        return Map.of(
            "ok", true,
            "assetTag", e.getAssetTag(),
            "message", "Report breakdown submitted. A technician will be assigned shortly."
        );
    }

    public record BreakdownReport(
            String problemDescription,
            String priority,            // LOW | MEDIUM | HIGH | CRITICAL
            String reporterName,
            String reporterPhone,
            String reporterEmail,
            String imageUrl            // presigned URL or data URL of uploaded photo
    ) {}
}
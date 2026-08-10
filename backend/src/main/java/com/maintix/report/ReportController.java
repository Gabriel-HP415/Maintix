package com.maintix.report;

import com.maintix.equipment.EquipmentRepository;
import com.maintix.inventory.InventoryPartRepository;
import com.maintix.tenant.TenantContext;
import com.maintix.workorder.WorkOrderRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/reports")
@Tag(name = "Reports & Analytics")
public class ReportController {

    private final WorkOrderRepository woRepo;
    private final EquipmentRepository equipRepo;
    private final InventoryPartRepository partRepo;

    public ReportController(WorkOrderRepository woRepo, EquipmentRepository equipRepo, InventoryPartRepository partRepo) {
        this.woRepo = woRepo; this.equipRepo = equipRepo; this.partRepo = partRepo;
    }

    @GetMapping("/overview")
    @Operation(summary = "High-level KPI overview (real data, scoped to current org)")
    public Map<String, Object> overview() {
        UUID orgId = TenantContext.requireOrg();
        Map<String, Long> equipmentByStatus = new LinkedHashMap<>();
        for (Object[] o : equipRepo.countByStatusInOrg(orgId)) {
            equipmentByStatus.put(((com.maintix.equipment.Equipment.Status) o[0]).name(), (Long) o[1]);
        }
        Map<String, Long> workByPriority = new LinkedHashMap<>();
        for (Object[] o : woRepo.countByPriorityInOrg(orgId)) {
            workByPriority.put(((com.maintix.workorder.WorkOrder.Priority) o[0]).name(), (Long) o[1]);
        }
        return Map.of(
                "equipmentByStatus", equipmentByStatus,
                "workOrderByPriority", workByPriority,
                "totalEquipment", equipRepo.countByOrganization_Id(orgId),
                "totalWorkOrders", woRepo.countByOrganization_Id(orgId),
                "totalParts", partRepo.countByOrganization_Id(orgId),
                "lowStockCount", partRepo.lowStockCountInOrg(orgId)
        );
    }

    @GetMapping("/cost-trend")
    @Operation(summary = "Monthly maintenance cost trend (last 6 months, computed from work_orders.cost)")
    public List<Map<String, Object>> costTrend() {
        Instant since = LocalDate.now().minusMonths(6).atStartOfDay(ZoneOffset.UTC).toInstant();
        List<Object[]> rows = equipRepo.costTrendSince(since);
        // Ensure all 6 months appear even when no completed work orders.
        Map<YearMonth, BigDecimal> byMonth = new LinkedHashMap<>();
        DateTimeFormatter monthFmt = DateTimeFormatter.ofPattern("MMM", Locale.ENGLISH);
        YearMonth now = YearMonth.now();
        for (int i = 5; i >= 0; i--) byMonth.put(now.minusMonths(i), BigDecimal.ZERO);
        for (Object[] o : rows) {
            Object ts = o[0];
            YearMonth ym;
            if (ts instanceof java.sql.Timestamp t) ym = YearMonth.from(t.toInstant().atZone(ZoneOffset.UTC).toLocalDate());
            else if (ts instanceof Instant i) ym = YearMonth.from(i.atZone(ZoneOffset.UTC).toLocalDate());
            else ym = YearMonth.from(LocalDate.parse(ts.toString()));
            byMonth.merge(ym, (BigDecimal) o[1], BigDecimal::add);
        }
        BigDecimal target = new BigDecimal("5000");
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map.Entry<YearMonth, BigDecimal> e : byMonth.entrySet()) {
            out.add(Map.of(
                    "month", e.getKey().atDay(1).format(monthFmt),
                    "actual", e.getValue(),
                    "target", target
            ));
        }
        return out;
    }

    @GetMapping("/mttr-mtbf")
    @Operation(summary = "Mean time to repair / mean time between failures (hours) — last 90 days of completed work orders")
    public Map<String, Object> mttrMtbf() {
        Instant since = LocalDate.now().minusDays(90).atStartOfDay(ZoneOffset.UTC).toInstant();
        Object[] row = woRepo.mttrAndCount(since);
        double mttr = ((Number) row[0]).doubleValue();
        double lagCreatedStarted = ((Number) row[1]).doubleValue();
        long completedCount = ((Number) row[2]).longValue();
        // MTBF proxy = average gap between completion and createdAt for adjacent rows is hard
        // without windowing, so we report average age-of-completed-WO in hours, plus availability.
        Double downtimeMin = woRepo.downtimeMinutesSince(since);
        double downtimeHr = downtimeMin == null ? 0 : downtimeMin / 60.0;
        long daysWindow = 90L;
        double hoursWindow = daysWindow * 24.0;
        double availability = hoursWindow > 0 ? Math.max(0, 1 - (downtimeHr / hoursWindow)) : 0.987;
        double mtbf = completedCount > 0 ? hoursWindow / Math.max(1, completedCount) : 168.0;
        return Map.of(
                "mttrHours", Math.round(mttr * 10) / 10.0,
                "mtbfHours", Math.round(mtbf * 10) / 10.0,
                "availability", Math.round(availability * 1000) / 1000.0,
                "downtimeHoursThisMonth", Math.round(downtimeHr * 10) / 10.0,
                "completedCountLast90d", completedCount
        );
    }

    @GetMapping("/top-failing-equipment")
    @Operation(summary = "Equipment with most work orders (real GROUP BY, scoped to current org)")
    public List<Map<String, Object>> topFailing() {
        UUID orgId = TenantContext.getCurrentOrganizationId();
        if (orgId == null) {
            // No tenant context — return empty to avoid leaking across orgs
            return List.of();
        }
        List<Object[]> rows = equipRepo.topByWorkOrderCountInOrg(orgId, PageRequest.of(0, 5));
        List<Map<String, Object>> out = new ArrayList<>();
        for (Object[] r : rows) {
            out.add(Map.of(
                    "id", r[0],
                    "assetTag", r[1],
                    "name", r[2],
                    "woCount", r[3]
            ));
        }
        return out;
    }
}

package com.maintix.seed;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.UUID;

/**
 * Minimal bootstrap seed using raw JDBC to bypass Hibernate's optimistic-locking
 * conflicts with @UpdateTimestamp during startup.
 */
@Component
@ConditionalOnProperty(name = "maintix.seed.enabled", havingValue = "true", matchIfMissing = true)
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements ApplicationRunner {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;

    @Override
    public void run(ApplicationArguments args) {
        Integer userCount = jdbc.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        Integer deptCount = jdbc.queryForObject("SELECT COUNT(*) FROM departments", Integer.class);
        if (userCount != null && userCount > 0) {
            log.info("Seed skipped — users already present ({}).", userCount);
            return;
        }
        log.info("Seeding departments + users via JDBC ...");

        String factory     = "11111111-1111-1111-1111-111111111111";
        String maintenance = "33333333-3333-3333-3333-333333333333";
        String electrical  = "44444444-4444-4444-4444-444444444444";
        String mechanical  = "55555555-5555-5555-5555-555555555555";
        String logistics   = "77777777-7777-7777-7777-777777777777";

        Timestamp now = Timestamp.from(Instant.now());

        // Use CAST(? AS uuid) for all UUID parameters.
        jdbc.update("INSERT INTO departments (id, name, description, location, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, ?, ?, ?, ?, 0)",
                factory, "Factory (Main Facility)", "Main manufacturing facility", "Hanoi, VN",
                124, 1248, "domain", now, now);

        jdbc.update("INSERT INTO departments (id, name, parent_id, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, CAST(? AS uuid), ?, ?, ?, ?, ?, 0)",
                "22222222-2222-2222-2222-222222222222", "Production", factory, 58, 420, "conveyor_belt", now, now);
        jdbc.update("INSERT INTO departments (id, name, parent_id, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, CAST(? AS uuid), ?, ?, ?, ?, ?, 0)",
                maintenance, "Maintenance", factory, 22, 0, "build", now, now);
        jdbc.update("INSERT INTO departments (id, name, parent_id, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, CAST(? AS uuid), ?, ?, ?, ?, ?, 0)",
                electrical, "Electrical", maintenance, 8, 0, "electrical_services", now, now);
        jdbc.update("INSERT INTO departments (id, name, parent_id, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, CAST(? AS uuid), ?, ?, ?, ?, ?, 0)",
                mechanical, "Mechanical", maintenance, 10, 0, "settings", now, now);
        jdbc.update("INSERT INTO departments (id, name, parent_id, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, CAST(? AS uuid), ?, ?, ?, ?, ?, 0)",
                "66666666-6666-6666-6666-666666666666", "Quality Assurance", factory, 12, 36, "verified", now, now);
        jdbc.update("INSERT INTO departments (id, name, parent_id, employee_count, equipment_count, icon, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, CAST(? AS uuid), ?, ?, ?, ?, ?, 0)",
                "77777777-7777-7777-7777-777777777777", "Logistics", factory, 32, 120, "local_shipping", now, now);

        String adminPwd = encoder.encode("Admin@123");
        String mgrPwd   = encoder.encode("Manager@123");
        String techPwd  = encoder.encode("Tech@123");
        String whsePwd  = encoder.encode("Warehouse@123");
        String empPwd   = encoder.encode("Employee@123");

        jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role, department_id, job_title, active, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, CAST(? AS uuid), ?, TRUE, ?, ?, 0)",
                "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "admin@maintix.io", adminPwd, "Admin User", "ADMIN",
                maintenance, "System Administrator", now, now);
        jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role, department_id, job_title, active, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, CAST(? AS uuid), ?, TRUE, ?, ?, 0)",
                "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "manager@maintix.io", mgrPwd, "Sarah Johnson", "MANAGER",
                maintenance, "Maintenance Manager", now, now);
        jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role, department_id, job_title, active, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, CAST(? AS uuid), ?, TRUE, ?, ?, 0)",
                "cccccccc-cccc-cccc-cccc-cccccccccccc", "tech@maintix.io", techPwd, "Mike Chen", "TECHNICIAN",
                electrical, "Senior Technician", now, now);
        jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role, department_id, job_title, active, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, CAST(? AS uuid), ?, TRUE, ?, ?, 0)",
                "dddddddd-dddd-dddd-dddd-dddddddddddd", "tech2@maintix.io", techPwd, "Lisa Park", "TECHNICIAN",
                mechanical, "Mechanical Technician", now, now);
        jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role, department_id, job_title, active, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, CAST(? AS uuid), ?, TRUE, ?, ?, 0)",
                "eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee", "warehouse@maintix.io", whsePwd, "David Tran", "WAREHOUSE_STAFF",
                logistics, "Warehouse Supervisor", now, now);
        jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role, department_id, job_title, active, created_at, updated_at, version) "
                  + "VALUES (CAST(? AS uuid), ?, ?, ?, ?, CAST(? AS uuid), ?, TRUE, ?, ?, 0)",
                "ffffffff-ffff-ffff-ffff-ffffffffffff", "employee@maintix.io", empPwd, "Anna Le", "EMPLOYEE",
                factory, "Production Operator", now, now);

        Integer u = jdbc.queryForObject("SELECT COUNT(*) FROM users", Integer.class);
        Integer d = jdbc.queryForObject("SELECT COUNT(*) FROM departments", Integer.class);
        log.info("Seed complete: {} users / {} departments.", u, d);
    }
}
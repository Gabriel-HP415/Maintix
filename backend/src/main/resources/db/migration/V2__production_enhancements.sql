-- Maintix V2 — production-quality enhancements
-- Adds: application settings, inventory movement audit, work-order part
-- consumption, work-order comments, and supporting indexes. Existing data is
-- preserved (no destructive changes).

CREATE TABLE IF NOT EXISTS app_settings (
    id                  BOOLEAN PRIMARY KEY DEFAULT TRUE,
    org_name            VARCHAR(150) NOT NULL DEFAULT 'Maintix Industries',
    admin_email         VARCHAR(150),
    timezone            VARCHAR(60) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    locale              VARCHAR(20) NOT NULL DEFAULT 'en-US',
    smtp_host           VARCHAR(200),
    smtp_port           INTEGER,
    smtp_username       VARCHAR(150),
    smtp_password       VARCHAR(150),
    smtp_tls            BOOLEAN NOT NULL DEFAULT TRUE,
    storage_provider    VARCHAR(20) NOT NULL DEFAULT 'minio',
    storage_bucket      VARCHAR(100) NOT NULL DEFAULT 'maintix-files',
    storage_endpoint    VARCHAR(300),
    audit_log_retention_days INTEGER NOT NULL DEFAULT 90,
    work_order_number_prefix VARCHAR(10) NOT NULL DEFAULT 'WO',
    updated_at          TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT app_settings_singleton CHECK (id)
);

INSERT INTO app_settings (id) VALUES (TRUE) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS inventory_movements (
    id              UUID PRIMARY KEY,
    part_id         UUID NOT NULL REFERENCES inventory_parts(id),
    delta           INTEGER NOT NULL,
    quantity_after  INTEGER NOT NULL,
    reason          VARCHAR(30) NOT NULL,
    note            VARCHAR(300),
    work_order_id   UUID REFERENCES work_orders(id),
    actor_user_id   UUID REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_movements_part ON inventory_movements(part_id);
CREATE INDEX IF NOT EXISTS idx_movements_wo ON inventory_movements(work_order_id);

CREATE TABLE IF NOT EXISTS work_order_parts (
    work_order_id   UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    part_id         UUID NOT NULL REFERENCES inventory_parts(id),
    quantity        INTEGER NOT NULL,
    unit_cost_snapshot NUMERIC(12,2),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    PRIMARY KEY (work_order_id, part_id)
);

CREATE TABLE IF NOT EXISTS work_order_comments (
    id              UUID PRIMARY KEY,
    work_order_id   UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    author_user_id  UUID REFERENCES users(id),
    author_name     VARCHAR(150) NOT NULL,
    body            TEXT NOT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wo_comments ON work_order_comments(work_order_id);

CREATE INDEX IF NOT EXISTS idx_wo_status_priority   ON work_orders(status, priority);
CREATE INDEX IF NOT EXISTS idx_wo_due               ON work_orders(due_date);
CREATE INDEX IF NOT EXISTS idx_wo_completed         ON work_orders(completed_at);
CREATE INDEX IF NOT EXISTS idx_equip_asset_tag      ON equipment(asset_tag);
CREATE INDEX IF NOT EXISTS idx_users_role_active    ON users(role, active);
CREATE INDEX IF NOT EXISTS idx_pm_active_next       ON pm_schedules(active, next_due_at);

-- Soft-delete + audit columns that the production layer expects.
ALTER TABLE equipment        ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMP;
ALTER TABLE work_orders      ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMP;
ALTER TABLE inventory_parts  ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMP;
ALTER TABLE users            ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMP;
ALTER TABLE departments      ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMP;
ALTER TABLE pm_schedules     ADD COLUMN IF NOT EXISTS deleted_at      TIMESTAMP;

-- Optimistic locking — required by @Version fields on the entities.
ALTER TABLE users              ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE equipment          ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE departments        ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE inventory_parts    ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE pm_schedules       ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE work_orders        ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE notifications      ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;

-- Maintix V3 — CMMS workflow completion
-- Aligns the schema with the five-role workflow described in tongquanduandanglam.txt.
-- Adds: suppliers, purchase orders (with line items), work-order checklist items,
-- work-order attachments (photo uploads). All changes are additive.

-- 1. Suppliers — replaces the loose "supplier" string on inventory_parts.
CREATE TABLE IF NOT EXISTS suppliers (
    id              UUID PRIMARY KEY,
    code            VARCHAR(30) NOT NULL UNIQUE,
    name            VARCHAR(200) NOT NULL,
    contact_name    VARCHAR(150),
    email           VARCHAR(150),
    phone           VARCHAR(30),
    address         VARCHAR(300),
    tax_id          VARCHAR(50),
    notes           VARCHAR(500),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now(),
    version         BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_supplier_name ON suppliers(name);
CREATE INDEX IF NOT EXISTS idx_supplier_active ON suppliers(active);

-- Link inventory_parts to suppliers (FK) while keeping the legacy string for
-- backward compatibility with seeded data.
ALTER TABLE inventory_parts
    ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id);
CREATE INDEX IF NOT EXISTS idx_part_supplier ON inventory_parts(supplier_id);

-- 2. Purchase orders — what warehouse staff create to restock low parts.
CREATE TABLE IF NOT EXISTS purchase_orders (
    id              UUID PRIMARY KEY,
    po_number       VARCHAR(30) NOT NULL UNIQUE,
    supplier_id     UUID NOT NULL REFERENCES suppliers(id),
    status          VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    order_date      DATE NOT NULL,
    expected_date   DATE,
    received_date   DATE,
    total_cost      NUMERIC(14,2) NOT NULL DEFAULT 0,
    notes           VARCHAR(500),
    created_by      UUID REFERENCES users(id),
    approved_by     UUID REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now(),
    version         BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_po_supplier ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_po_status    ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_po_order     ON purchase_orders(order_date DESC);

-- PO line items — one PO can buy many parts.
CREATE TABLE IF NOT EXISTS purchase_order_lines (
    id              UUID PRIMARY KEY,
    purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    part_id         UUID NOT NULL REFERENCES inventory_parts(id),
    quantity        INTEGER NOT NULL,
    unit_cost       NUMERIC(12,2) NOT NULL,
    line_total      NUMERIC(14,2) NOT NULL,
    received_qty    INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_po_line_po    ON purchase_order_lines(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_po_line_part  ON purchase_order_lines(part_id);

-- 3. Work-order checklist — what the technician must tick off.
CREATE TABLE IF NOT EXISTS work_order_checklist (
    id              UUID PRIMARY KEY,
    work_order_id   UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    position        INTEGER NOT NULL,
    label           VARCHAR(300) NOT NULL,
    done            BOOLEAN NOT NULL DEFAULT FALSE,
    done_at         TIMESTAMP,
    done_by         UUID REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wo_checklist ON work_order_checklist(work_order_id, position);

-- 4. Work-order attachments — photos, PDFs, anything uploaded to the WO.
CREATE TABLE IF NOT EXISTS work_order_attachments (
    id              UUID PRIMARY KEY,
    work_order_id   UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    file_name       VARCHAR(300) NOT NULL,
    content_type    VARCHAR(120) NOT NULL,
    size_bytes      BIGINT NOT NULL,
    storage_key     VARCHAR(500) NOT NULL,
    public_url      VARCHAR(500),
    kind            VARCHAR(20) NOT NULL DEFAULT 'PHOTO',
    uploaded_by     UUID REFERENCES users(id),
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_wo_attachments ON work_order_attachments(work_order_id, created_at DESC);

-- 5. Equipment lifecycle extension — fuller chain per tongquanduandanglam.txt.
--    Current statuses (per V1/V2): RUNNING, MAINTENANCE, BROKEN, INACTIVE.
--    V3 adds: PURCHASED, INSTALLED, REPAIR, DISPOSED. Application layer (and
--    existing CHECK constraints if any) should accept the new values; if a
--    CHECK constraint exists, it must be replaced.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'equipment_status_check'
  ) THEN
    ALTER TABLE equipment DROP CONSTRAINT equipment_status_check;
  END IF;
END$$;
ALTER TABLE equipment
    ADD CONSTRAINT equipment_status_check
    CHECK (status IN ('PURCHASED','INSTALLED','RUNNING','MAINTENANCE','REPAIR','INACTIVE','DISPOSED','BROKEN'));

-- 6. User-role extension — five-role model per tongquanduandanglam.txt.
--    V1's CHECK only allowed ADMIN/MANAGER/TECHNICIAN/VIEWER; V3 adds
--    WAREHOUSE_STAFF and EMPLOYEE.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conname = 'users_role_check'
  ) THEN
    ALTER TABLE users DROP CONSTRAINT users_role_check;
  END IF;
END$$;
ALTER TABLE users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('ADMIN','MANAGER','TECHNICIAN','WAREHOUSE_STAFF','EMPLOYEE'));
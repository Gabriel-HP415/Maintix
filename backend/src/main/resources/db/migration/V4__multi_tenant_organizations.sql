-- Maintix V4 — Multi-tenant Organization Architecture
-- Adds: organizations table, organization_id FK on all business tables,
-- tenant context extraction from JWT, and index support for tenant queries.
-- All existing data is preserved — new columns are nullable first, then
-- NOT NULL after the seed assigns org IDs.

-- 1. Organization — the root tenant entity.
CREATE TABLE IF NOT EXISTS organizations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(200) NOT NULL,
    slug            VARCHAR(100) NOT NULL UNIQUE,
    industry        VARCHAR(50),
    phone           VARCHAR(30),
    address         VARCHAR(300),
    employee_count  VARCHAR(20),
    maint_team_size VARCHAR(20),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now(),
    version         BIGINT NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_org_slug ON organizations(slug);
CREATE INDEX IF NOT EXISTS idx_org_active ON organizations(active);

-- 2. organization_id on every business table.
--    Made nullable first so existing rows don't break; seed will backfill
--    a default org. After seed, each column becomes NOT NULL.

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_users_org ON users(organization_id);

ALTER TABLE departments
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_dept_org ON departments(organization_id);

ALTER TABLE equipment
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_equip_org ON equipment(organization_id);

ALTER TABLE work_orders
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_wo_org ON work_orders(organization_id);

ALTER TABLE inventory_parts
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_part_org ON inventory_parts(organization_id);

ALTER TABLE suppliers
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_supplier_org ON suppliers(organization_id);

ALTER TABLE purchase_orders
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_po_org ON purchase_orders(organization_id);

ALTER TABLE inventory_movements
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_movement_org ON inventory_movements(organization_id);

ALTER TABLE pm_schedules
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_pm_org ON pm_schedules(organization_id);

ALTER TABLE notifications
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_notif_org ON notifications(organization_id);

ALTER TABLE work_order_checklist
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_wo_checklist_org ON work_order_checklist(organization_id);

ALTER TABLE work_order_attachments
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_wo_attach_org ON work_order_attachments(organization_id);

ALTER TABLE work_order_comments
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_wo_comment_org ON work_order_comments(organization_id);

ALTER TABLE work_order_parts
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id);
CREATE INDEX IF NOT EXISTS idx_wo_part_org ON work_order_parts(organization_id);

-- 3. Cascade deletes so that removing an org cleans up all tenant data.
--    FK columns already created above; now add ON DELETE CASCADE where needed.

-- handled per-table below via ALTER (Postgres requires separate statement per table)
DO $$
BEGIN
  -- users
  EXECUTE format('ALTER TABLE users              DROP CONSTRAINT IF EXISTS %I', 'users_organization_id_fkey');
  ALTER TABLE users              ADD CONSTRAINT users_organization_id_fkey              FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- departments
  EXECUTE format('ALTER TABLE departments        DROP CONSTRAINT IF EXISTS %I', 'departments_organization_id_fkey');
  ALTER TABLE departments        ADD CONSTRAINT departments_organization_id_fkey        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- equipment
  EXECUTE format('ALTER TABLE equipment          DROP CONSTRAINT IF EXISTS %I', 'equipment_organization_id_fkey');
  ALTER TABLE equipment          ADD CONSTRAINT equipment_organization_id_fkey          FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- work_orders
  EXECUTE format('ALTER TABLE work_orders        DROP CONSTRAINT IF EXISTS %I', 'work_orders_organization_id_fkey');
  ALTER TABLE work_orders        ADD CONSTRAINT work_orders_organization_id_fkey        FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- inventory_parts
  EXECUTE format('ALTER TABLE inventory_parts    DROP CONSTRAINT IF EXISTS %I', 'inventory_parts_organization_id_fkey');
  ALTER TABLE inventory_parts    ADD CONSTRAINT inventory_parts_organization_id_fkey    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- suppliers
  EXECUTE format('ALTER TABLE suppliers          DROP CONSTRAINT IF EXISTS %I', 'suppliers_organization_id_fkey');
  ALTER TABLE suppliers          ADD CONSTRAINT suppliers_organization_id_fkey          FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- purchase_orders
  EXECUTE format('ALTER TABLE purchase_orders    DROP CONSTRAINT IF EXISTS %I', 'purchase_orders_organization_id_fkey');
  ALTER TABLE purchase_orders    ADD CONSTRAINT purchase_orders_organization_id_fkey    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- inventory_movements
  EXECUTE format('ALTER TABLE inventory_movements DROP CONSTRAINT IF EXISTS %I', 'inventory_movements_organization_id_fkey');
  ALTER TABLE inventory_movements ADD CONSTRAINT inventory_movements_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- pm_schedules
  EXECUTE format('ALTER TABLE pm_schedules      DROP CONSTRAINT IF EXISTS %I', 'pm_schedules_organization_id_fkey');
  ALTER TABLE pm_schedules      ADD CONSTRAINT pm_schedules_organization_id_fkey      FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- notifications
  EXECUTE format('ALTER TABLE notifications     DROP CONSTRAINT IF EXISTS %I', 'notifications_organization_id_fkey');
  ALTER TABLE notifications     ADD CONSTRAINT notifications_organization_id_fkey     FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- work_order_checklist
  EXECUTE format('ALTER TABLE work_order_checklist DROP CONSTRAINT IF EXISTS %I', 'work_order_checklist_organization_id_fkey');
  ALTER TABLE work_order_checklist ADD CONSTRAINT work_order_checklist_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- work_order_attachments
  EXECUTE format('ALTER TABLE work_order_attachments DROP CONSTRAINT IF EXISTS %I', 'work_order_attachments_organization_id_fkey');
  ALTER TABLE work_order_attachments ADD CONSTRAINT work_order_attachments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- work_order_comments
  EXECUTE format('ALTER TABLE work_order_comments DROP CONSTRAINT IF EXISTS %I', 'work_order_comments_organization_id_fkey');
  ALTER TABLE work_order_comments ADD CONSTRAINT work_order_comments_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
  -- work_order_parts
  EXECUTE format('ALTER TABLE work_order_parts   DROP CONSTRAINT IF EXISTS %I', 'work_order_parts_organization_id_fkey');
  ALTER TABLE work_order_parts   ADD CONSTRAINT work_order_parts_organization_id_fkey   FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
END $$;

-- 4. app_settings: replace singleton org_name with a proper org FK.
ALTER TABLE app_settings
    ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL;

-- 5. Default org for the seed — will be backfilled by DataSeeder.
--    Creating it here so seed can reference a stable ID.
INSERT INTO organizations (id, name, slug, industry, phone, address, active, created_at, updated_at, version)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    'Maintix Demo Organization',
    'maintix-demo',
    'manufacturing',
    '+84 24 0000 0000',
    'Hanoi, Vietnam',
    TRUE,
    now(),
    now(),
    0
) ON CONFLICT DO NOTHING;

-- 6. Backfill any pre-existing rows (for upgrading installations) so the
--    NOT NULL constraints can be enforced safely. Each row that existed
--    before this migration is assigned to the default organization.
UPDATE users                  SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE departments            SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE equipment              SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE work_orders            SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE inventory_parts        SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE suppliers              SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE purchase_orders        SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE inventory_movements    SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE pm_schedules           SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE notifications          SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE work_order_checklist   SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE work_order_attachments SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE work_order_comments    SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;
UPDATE work_order_parts       SET organization_id = '00000000-0000-0000-0000-000000000001' WHERE organization_id IS NULL;

-- 7. Enforce NOT NULL on core tables now that every row has an org.
ALTER TABLE users                 ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE departments           ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE equipment             ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE work_orders           ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE inventory_parts       ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE suppliers             ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE purchase_orders       ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE pm_schedules          ALTER COLUMN organization_id SET NOT NULL;
ALTER TABLE notifications         ALTER COLUMN organization_id SET NOT NULL;

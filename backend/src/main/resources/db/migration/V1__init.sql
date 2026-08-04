-- Maintix initial schema

CREATE TABLE departments (
    id              UUID PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    description     VARCHAR(500),
    location        VARCHAR(100),
    parent_id       UUID REFERENCES departments(id),
    manager_id      UUID,
    employee_count  INTEGER DEFAULT 0,
    equipment_count INTEGER DEFAULT 0,
    icon            VARCHAR(30),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_dept_parent ON departments(parent_id);
CREATE INDEX idx_dept_manager ON departments(manager_id);

CREATE TABLE users (
    id              UUID PRIMARY KEY,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password_hash   VARCHAR(100) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(30),
    avatar_url      VARCHAR(500),
    role            VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN','MANAGER','TECHNICIAN','VIEWER')),
    department_id   UUID REFERENCES departments(id),
    job_title       VARCHAR(80),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_users_dept ON users(department_id);

CREATE TABLE equipment (
    id                    UUID PRIMARY KEY,
    asset_tag             VARCHAR(50) NOT NULL UNIQUE,
    name                  VARCHAR(200) NOT NULL,
    manufacturer          VARCHAR(100),
    model                 VARCHAR(100),
    serial_number         VARCHAR(100),
    category              VARCHAR(30),
    status                VARCHAR(20) NOT NULL CHECK (status IN ('RUNNING','MAINTENANCE','BROKEN','INACTIVE')),
    department_id         UUID REFERENCES departments(id),
    location              VARCHAR(150),
    installed_at          DATE,
    warranty_expires_at   DATE,
    last_maintenance_at   DATE,
    next_maintenance_at   DATE,
    health_score          INTEGER,
    criticality           VARCHAR(20),
    purchase_cost         NUMERIC(14,2),
    image_url             VARCHAR(500),
    notes                 VARCHAR(2000),
    created_at            TIMESTAMP NOT NULL DEFAULT now(),
    updated_at            TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_equip_status ON equipment(status);
CREATE INDEX idx_equip_dept ON equipment(department_id);

CREATE TABLE inventory_parts (
    id                  UUID PRIMARY KEY,
    sku                 VARCHAR(50) NOT NULL UNIQUE,
    name                VARCHAR(200) NOT NULL,
    description         VARCHAR(500),
    category            VARCHAR(50),
    unit                VARCHAR(30),
    quantity_on_hand    INTEGER NOT NULL DEFAULT 0,
    reorder_point       INTEGER NOT NULL DEFAULT 0,
    reorder_quantity    INTEGER,
    unit_cost           NUMERIC(12,2),
    location            VARCHAR(150),
    supplier            VARCHAR(80),
    image_url           VARCHAR(500),
    created_at          TIMESTAMP NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_part_category ON inventory_parts(category);

CREATE TABLE work_orders (
    id                UUID PRIMARY KEY,
    wo_number         VARCHAR(30) NOT NULL UNIQUE,
    title             VARCHAR(200) NOT NULL,
    description       VARCHAR(2000),
    status            VARCHAR(20) NOT NULL CHECK (status IN ('BACKLOG','SCHEDULED','IN_PROGRESS','REVIEW','DONE','CANCELLED')),
    priority          VARCHAR(20) NOT NULL CHECK (priority IN ('LOW','MEDIUM','HIGH','CRITICAL')),
    type              VARCHAR(20) NOT NULL CHECK (type IN ('CORRECTIVE','PREVENTIVE','INSPECTION','EMERGENCY')),
    equipment_id      UUID REFERENCES equipment(id),
    assignee_id       UUID REFERENCES users(id),
    reporter_id       UUID REFERENCES users(id),
    due_date          DATE,
    started_at        TIMESTAMP,
    completed_at      TIMESTAMP,
    estimated_hours   DOUBLE PRECISION,
    actual_hours      DOUBLE PRECISION,
    cost              NUMERIC(12,2),
    created_at        TIMESTAMP NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_wo_status ON work_orders(status);
CREATE INDEX idx_wo_equip ON work_orders(equipment_id);
CREATE INDEX idx_wo_assignee ON work_orders(assignee_id);

CREATE TABLE pm_schedules (
    id                UUID PRIMARY KEY,
    title             VARCHAR(200) NOT NULL,
    description       VARCHAR(1000),
    equipment_id      UUID NOT NULL REFERENCES equipment(id),
    assignee_id       UUID REFERENCES users(id),
    frequency         VARCHAR(20) NOT NULL CHECK (frequency IN ('DAILY','WEEKLY','MONTHLY','QUARTERLY','SEMI_ANNUAL','ANNUAL')),
    next_due_at       DATE,
    last_done_at      DATE,
    estimated_hours   DOUBLE PRECISION,
    active            BOOLEAN NOT NULL DEFAULT TRUE,
    created_at        TIMESTAMP NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_pm_next ON pm_schedules(next_due_at);
CREATE INDEX idx_pm_equip ON pm_schedules(equipment_id);

CREATE TABLE notifications (
    id          UUID PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id),
    type        VARCHAR(30) NOT NULL,
    title       VARCHAR(200) NOT NULL,
    message     VARCHAR(500),
    link_url    VARCHAR(500),
    read        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_user ON notifications(user_id);
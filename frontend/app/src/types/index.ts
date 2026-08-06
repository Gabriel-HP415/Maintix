export type Role =
  | "ADMIN"
  | "MANAGER"
  | "TECHNICIAN"
  | "WAREHOUSE_STAFF"
  | "EMPLOYEE";

export interface UserDto {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: Role;
  departmentId?: string;
  departmentName?: string;
  jobTitle?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSummary {
  total: number;
  active: number;
  byRole: Record<Role, number>;
}

export interface DepartmentDto {
  id: string;
  name: string;
  description?: string;
  location?: string;
  parentId?: string;
  managerId?: string;
  employeeCount?: number;
  equipmentCount?: number;
  icon?: string;
  createdAt: string;
  updatedAt: string;
}
export interface DepartmentTreeNode {
  node: DepartmentDto;
  children: DepartmentTreeNode[];
}

export interface EquipmentDto {
  id: string;
  assetTag: string;
  name: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  category?: string;
  status:
    | "PURCHASED"
    | "INSTALLED"
    | "RUNNING"
    | "MAINTENANCE"
    | "REPAIR"
    | "INACTIVE"
    | "DISPOSED"
    | "BROKEN";
  departmentId?: string;
  departmentName?: string;
  location?: string;
  installedAt?: string;
  warrantyExpiresAt?: string;
  lastMaintenanceAt?: string;
  nextMaintenanceAt?: string;
  healthScore?: number;
  criticality?: string;
  purchaseCost?: number;
  imageUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
export type EquipmentCategory =
  | "MECHANICAL" | "ELECTRICAL" | "HYDRAULIC" | "PNEUMATIC" | "ELECTRONIC" | "OTHER";

export interface EquipmentSummary {
  total: number;
  byStatus: Record<string, number>;
  byCategory: Record<string, number>;
}

export type WorkOrderStatus =
  | "BACKLOG" | "SCHEDULED" | "IN_PROGRESS" | "REVIEW" | "DONE" | "CANCELLED";
export type WorkOrderPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type WorkOrderType = "CORRECTIVE" | "PREVENTIVE" | "INSPECTION" | "EMERGENCY";

export interface WorkOrderDto {
  id: string;
  woNumber: string;
  title: string;
  description?: string;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  type: WorkOrderType;
  equipmentId?: string;
  equipmentName?: string;
  equipmentAssetTag?: string;
  assigneeId?: string;
  assigneeName?: string;
  assigneeAvatar?: string;
  reporterId?: string;
  reporterName?: string;
  dueDate?: string;
  startedAt?: string;
  completedAt?: string;
  estimatedHours?: number;
  actualHours?: number;
  cost?: number;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryPartDto {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category?: string;
  unit?: string;
  quantityOnHand: number;
  reorderPoint: number;
  reorderQuantity?: number;
  unitCost?: number;
  location?: string;
  supplier?: string;
  imageUrl?: string;
  lowStock: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovementDto {
  id: string;
  partId: string;
  partSku: string;
  partName: string;
  delta: number;
  quantityAfter: number;
  reason: string;
  note?: string;
  workOrderId?: string;
  workOrderNumber?: string;
  actorId?: string;
  actorName?: string;
  createdAt: string;
}

export interface InventoryStats {
  totalSkus: number;
  totalUnits: number;
  totalValue: number;
  lowStockCount: number;
  lowStockParts: InventoryPartDto[];
}

export interface PmScheduleDto {
  id: string;
  title: string;
  description?: string;
  equipmentId: string;
  equipmentName?: string;
  equipmentAssetTag?: string;
  assigneeId?: string;
  assigneeName?: string;
  frequency: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "SEMI_ANNUAL" | "ANNUAL";
  nextDueAt?: string;
  lastDoneAt?: string;
  estimatedHours?: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDto {
  id: string;
  userId: string;
  type: string;
  title: string;
  message?: string;
  linkUrl?: string;
  read: boolean;
  createdAt: string;
}

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  numberOfElements?: number;
  first?: boolean;
  last?: boolean;
  summary?: Record<string, unknown>;
}

export interface AppSettingDto {
  orgName: string;
  adminEmail?: string;
  timezone: string;
  locale: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  smtpPassword?: string;
  smtpTls?: boolean;
  storageProvider: string;
  storageBucket: string;
  storageEndpoint?: string;
  auditLogRetentionDays?: number;
  workOrderNumberPrefix?: string;
  updatedAt: string;
}

// ─── Inventory / Suppliers / Purchase Orders ───────────────────────────────
export interface SupplierDto {
  id: string;
  code: string;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  notes?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PurchaseOrderStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "ORDERED"
  | "RECEIVED"
  | "CANCELLED";

export interface PurchaseOrderLineDto {
  id?: string;
  partId: string;
  partSku?: string;
  partName?: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  receivedQty?: number;
}

export interface PurchaseOrderDto {
  id?: string;
  poNumber: string;
  supplierId: string;
  supplierName?: string;
  status: PurchaseOrderStatus;
  orderDate: string;
  expectedDate?: string;
  receivedDate?: string;
  totalCost: number;
  notes?: string;
  createdById?: string;
  createdByName?: string;
  approvedById?: string;
  approvedByName?: string;
  lines: PurchaseOrderLineDto[];
  createdAt?: string;
  updatedAt?: string;
}

// ─── Work Order checklist / comments / attachments / parts ─────────────────
export interface WorkOrderChecklistItemDto {
  id: string;
  workOrderId: string;
  position: number;
  label: string;
  done: boolean;
  doneAt?: string;
  doneById?: string;
  doneByName?: string;
  createdAt?: string;
}

export interface WorkOrderAttachmentDto {
  id: string;
  workOrderId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  storageKey: string;
  publicUrl?: string;
  kind: string;
  uploadedById?: string;
  uploadedByName?: string;
  createdAt: string;
}

export interface WorkOrderPartDto {
  workOrderId: string;
  partId: string;
  partSku?: string;
  partName?: string;
  quantity: number;
  unitCostSnapshot?: number;
  createdAt?: string;
}

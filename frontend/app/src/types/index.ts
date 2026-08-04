export type Role = "ADMIN" | "MANAGER" | "TECHNICIAN" | "VIEWER";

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
  status: "RUNNING" | "MAINTENANCE" | "BROKEN" | "INACTIVE";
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

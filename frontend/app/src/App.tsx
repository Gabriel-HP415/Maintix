import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { Role } from "@/types";
import type { ReactNode } from "react";

import AppLayout from "@/layouts/AppLayout";
import PublicLayout from "@/layouts/PublicLayout";
import LoginPage from "@/pages/LoginPage";
import LandingPage from "@/pages/LandingPage";
import FeaturesPage from "@/pages/FeaturesPage";
import PricingPage from "@/pages/PricingPage";
import FaqPage from "@/pages/FaqPage";
import RegisterPage from "@/pages/RegisterPage";

import DashboardPage from "@/pages/DashboardPage";
import EquipmentInventoryPage from "@/pages/EquipmentInventoryPage";
import EquipmentDetailPage from "@/pages/EquipmentDetailPage";
import EquipmentDetailTimelinePage from "@/pages/EquipmentDetailTimelinePage";
import WorkOrdersKanbanPage from "@/pages/WorkOrdersKanbanPage";
import PmCalendarPage from "@/pages/PmCalendarPage";
import InventoryDashboardPage from "@/pages/InventoryDashboardPage";
import InventoryPage from "@/pages/InventoryPage";
import SuppliersPage from "@/pages/SuppliersPage";
import PurchaseOrdersPage from "@/pages/PurchaseOrdersPage";
import DepartmentsPage from "@/pages/DepartmentsPage";
import UserManagementPage from "@/pages/UserManagementPage";
import ReportsAnalyticsPage from "@/pages/ReportsAnalyticsPage";
import SystemSettingsPage from "@/pages/SystemSettingsPage";
import MaintenancePage from "@/pages/MaintenancePage";

// Role-specific dashboards
import AdminDashboard from "@/pages/dashboards/AdminDashboard";
import ManagerDashboard from "@/pages/dashboards/ManagerDashboard";
import TechDashboard from "@/pages/dashboards/TechDashboard";
import WarehouseDashboard from "@/pages/dashboards/WarehouseDashboard";
import EmployeePortal from "@/pages/portal/EmployeePortal";

// Role report breakdown
import EquipmentReportPage from "@/pages/report/EquipmentReportPage";

/* ────────────────────────────────────────────────────────────────
 *  Route guards
 * ──────────────────────────────────────────────────────────────── */

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <span className="material-symbols-outlined text-primary-container text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
}

function RoleGuard({ allow, children }: { allow: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <span className="material-symbols-outlined text-primary-container text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!allow.includes(user.role as Role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

/**
 * Role-aware dashboard picker — sends each role to its dedicated dashboard
 * so the same `/dashboard` URL renders the right experience.
 */
function DashboardRouter() {
  const { user } = useAuth();
  if (!user) return <DashboardPage />;
  switch (user.role) {
    case "ADMIN":        return <AdminDashboard />;
    case "MANAGER":      return <ManagerDashboard />;
    case "TECHNICIAN":   return <TechDashboard />;
    case "WAREHOUSE_STAFF": return <WarehouseDashboard />;
    case "EMPLOYEE":     return <EmployeePortal />;
    default:             return <DashboardPage />;
  }
}

/* ──────────────────────────────────────────────────────────────── */

export default function App() {
  return (
    <Routes>
      {/* ─── PUBLIC WEBSITE ─── */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/faq" element={<FaqPage />} />
      </Route>

      {/* ─── AUTH ─── */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* ─── PROTECTED MANAGEMENT ─── */}
      <Route element={<Protected><AppLayout /></Protected>}>
        <Route path="/dashboard" element={<DashboardRouter />} />
        <Route path="/equipment" element={<EquipmentInventoryPage />} />
        <Route path="/equipment/:id" element={<EquipmentDetailPage />} />
        <Route path="/equipment/:id/timeline" element={<EquipmentDetailTimelinePage />} />
        <Route path="/maintenance" element={<MaintenancePage />} />
        <Route path="/work-orders" element={<WorkOrdersKanbanPage />} />
        <Route path="/inventory" element={<InventoryPage />} />
        <Route path="/inventory-dashboard" element={<InventoryDashboardPage />} />
        <Route path="/suppliers" element={<SuppliersPage />} />
        <Route path="/purchase-orders" element={<PurchaseOrdersPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/reports" element={<ReportsAnalyticsPage />} />
        <Route path="/pm-calendar" element={<PmCalendarPage />} />

        {/* ROLE-RESTRICTED */}
        <Route path="/users" element={
          <RoleGuard allow={["ADMIN", "MANAGER"]}>
            <UserManagementPage />
          </RoleGuard>
        } />
        <Route path="/settings" element={
          <RoleGuard allow={["ADMIN"]}>
            <SystemSettingsPage />
          </RoleGuard>
        } />
        <Route path="/admin/dashboard" element={
          <RoleGuard allow={["ADMIN"]}>
            <AdminDashboard />
          </RoleGuard>
        } />
        <Route path="/manager/dashboard" element={
          <RoleGuard allow={["MANAGER", "ADMIN"]}>
            <ManagerDashboard />
          </RoleGuard>
        } />
        <Route path="/tech/dashboard" element={
          <RoleGuard allow={["TECHNICIAN", "ADMIN"]}>
            <TechDashboard />
          </RoleGuard>
        } />
        <Route path="/warehouse/dashboard" element={
          <RoleGuard allow={["WAREHOUSE_STAFF", "ADMIN"]}>
            <WarehouseDashboard />
          </RoleGuard>
        } />
        <Route path="/portal" element={
          <RoleGuard allow={["EMPLOYEE", "ADMIN"]}>
            <EmployeePortal />
          </RoleGuard>
        } />
      </Route>

      {/* ─── PUBLIC QR REPORTING (no auth) ─── */}
      <Route path="/report/:assetTag" element={<EquipmentReportPage />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
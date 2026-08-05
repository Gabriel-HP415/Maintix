import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import AppLayout from "@/layouts/AppLayout";
import LoginPage from "@/pages/LoginPage";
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
import type { ReactNode } from "react";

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

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Protected><AppLayout /></Protected>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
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
        <Route path="/users" element={<UserManagementPage />} />
        <Route path="/reports" element={<ReportsAnalyticsPage />} />
        <Route path="/pm-calendar" element={<PmCalendarPage />} />
        <Route path="/settings" element={<SystemSettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
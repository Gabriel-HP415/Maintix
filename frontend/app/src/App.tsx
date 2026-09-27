import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import AppLayout from "@/layouts/AppLayout";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import LandingPage from "@/pages/LandingPage";
import AdminDashboardPage from "@/pages/AdminDashBoardPage";
import TechnicianDashboardPage from "@/pages/TechnicianDashboardPage";
import UserDashboardPage from "@/pages/UserDashboardPage";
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
import type { Role } from "@/types";

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <span className="material-symbols-outlined text-primary-container text-5xl animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function RoleProtected({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles: Role[];
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <span className="material-symbols-outlined text-primary-container text-5xl animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

/*
 * 3 WORKFLOW:
 *
 * USER        = EMPLOYEE + WAREHOUSE_STAFF
 * TECHNICIAN  = TECHNICIAN
 * ADMIN       = ADMIN + MANAGER
 *
 * Lưu ý:
 * Đây chỉ là cách gom workflow trên giao diện.
 * Role thật trong backend/database vẫn giữ nguyên 5 role.
 */

function RoleHome() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  switch (user.role) {
    case "ADMIN":
    case "MANAGER":
      return <Navigate to="/admin" replace />;

    case "TECHNICIAN":
      return <Navigate to="/technician" replace />;

    case "WAREHOUSE_STAFF":
    case "EMPLOYEE":
      return <Navigate to="/user" replace />;

    default:
      return <Navigate to="/login" replace />;
  }
}

/*
 * GuestHome:
 *   - Chưa đăng nhập → hiển thị Landing (trang marketing giới thiệu + Đăng ký / Đăng nhập)
 *   - Đã đăng nhập → phân luồng theo role vào dashboard tương ứng
 *
 * Đặt NGOÀI <Protected> để khách vãn lai có thể truy cập / và thấy Landing.
 */
function GuestHome() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <span className="material-symbols-outlined text-primary-container text-5xl animate-spin">
          progress_activity
        </span>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <RoleHome />;
}

export default function App() {
  return (
    <Routes>
      {/* ==================== PUBLIC ==================== */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* QR vẫn giữ nguyên */}
      <Route path="/qr/equipment/:id" element={<EquipmentDetailPage />} />

      {/* ==================== GUEST HOME ==================== */}
      {/* Đặt NGOÀI Protected để khách chưa đăng nhập có thể truy cập Landing.
          Nếu đã đăng nhập, GuestHome sẽ tự chuyển vào dashboard theo role. */}
      <Route path="/" element={<GuestHome />} />

      {/* ==================== PROTECTED ==================== */}
      <Route element={<Protected><AppLayout /></Protected>}>

        {/* ==================== ROLE-BASED HOMES ==================== */}
        {/* Sau khi đăng nhập, người dùng có thể vào /dashboard để phân luồng */}
        <Route path="/dashboard" element={<RoleHome />} />

        {/* ================================================== */}
        {/*                    3 WORKFLOW                      */}
        {/* ================================================== */}

        {/* ==================== USER ==================== */}
        <Route
          path="/user"
          element={
            <RoleProtected
              allowedRoles={["EMPLOYEE", "WAREHOUSE_STAFF"]}
            >
              <UserDashboardPage />
            </RoleProtected>
          }
        />

        {/* ==================== TECHNICIAN ==================== */}
        <Route
          path="/technician"
          element={
            <RoleProtected allowedRoles={["TECHNICIAN"]}>
              <TechnicianDashboardPage />
            </RoleProtected>
          }
        />

        {/* ==================== ADMIN ==================== */}
        <Route
          path="/admin"
          element={
            <RoleProtected allowedRoles={["ADMIN", "MANAGER"]}>
              <AdminDashboardPage />
            </RoleProtected>
          }
        />

        {/* ================================================== */}
        {/*                     ADMIN                           */}
        {/* ================================================== */}

        {/* Chỉ ADMIN thực sự */}
        <Route
          path="/users"
          element={
            <RoleProtected allowedRoles={["ADMIN"]}>
              <UserManagementPage />
            </RoleProtected>
          }
        />

        <Route
          path="/settings"
          element={
            <RoleProtected allowedRoles={["ADMIN"]}>
              <SystemSettingsPage />
            </RoleProtected>
          }
        />

        {/* ADMIN + MANAGER */}
        <Route
          path="/departments"
          element={
            <RoleProtected allowedRoles={["ADMIN", "MANAGER"]}>
              <DepartmentsPage />
            </RoleProtected>
          }
        />

        <Route
          path="/reports"
          element={
            <RoleProtected allowedRoles={["ADMIN", "MANAGER"]}>
              <ReportsAnalyticsPage />
            </RoleProtected>
          }
        />

        {/* ================================================== */}
        {/*                EQUIPMENT / MAINTENANCE             */}
        {/* ================================================== */}

        <Route
          path="/equipment"
          element={
            <RoleProtected
              allowedRoles={["ADMIN", "MANAGER", "TECHNICIAN"]}
            >
              <EquipmentInventoryPage />
            </RoleProtected>
          }
        />

        <Route
          path="/equipment/:id"
          element={
            <RoleProtected
              allowedRoles={["ADMIN", "MANAGER", "TECHNICIAN"]}
            >
              <EquipmentDetailPage />
            </RoleProtected>
          }
        />

        <Route
          path="/equipment/:id/timeline"
          element={
            <RoleProtected
              allowedRoles={["ADMIN", "MANAGER", "TECHNICIAN"]}
            >
              <EquipmentDetailTimelinePage />
            </RoleProtected>
          }
        />

        <Route
          path="/maintenance"
          element={
            <RoleProtected
              allowedRoles={["ADMIN", "MANAGER", "TECHNICIAN"]}
            >
              <MaintenancePage />
            </RoleProtected>
          }
        />

        {/* ================================================== */}
        {/*                    WORK ORDERS                      */}
        {/* ================================================== */}

        <Route
          path="/work-orders"
          element={
            <RoleProtected
              allowedRoles={[
                "ADMIN",
                "MANAGER",
                "TECHNICIAN",
                "EMPLOYEE",
              ]}
            >
              <WorkOrdersKanbanPage />
            </RoleProtected>
          }
        />

        <Route
          path="/pm-calendar"
          element={
            <RoleProtected
              allowedRoles={["ADMIN", "MANAGER", "TECHNICIAN"]}
            >
              <PmCalendarPage />
            </RoleProtected>
          }
        />

        {/* ================================================== */}
        {/*                     INVENTORY                        */}
        {/* ================================================== */}

        <Route
          path="/inventory"
          element={
            <RoleProtected
              allowedRoles={[
                "ADMIN",
                "MANAGER",
                "TECHNICIAN",
                "WAREHOUSE_STAFF",
              ]}
            >
              <InventoryPage />
            </RoleProtected>
          }
        />

        <Route
          path="/inventory-dashboard"
          element={
            <RoleProtected
              allowedRoles={[
                "ADMIN",
                "MANAGER",
                "WAREHOUSE_STAFF",
              ]}
            >
              <InventoryDashboardPage />
            </RoleProtected>
          }
        />

        <Route
          path="/suppliers"
          element={
            <RoleProtected
              allowedRoles={[
                "ADMIN",
                "MANAGER",
                "WAREHOUSE_STAFF",
              ]}
            >
              <SuppliersPage />
            </RoleProtected>
          }
        />

        <Route
          path="/purchase-orders"
          element={
            <RoleProtected
              allowedRoles={[
                "ADMIN",
                "MANAGER",
                "WAREHOUSE_STAFF",
              ]}
            >
              <PurchaseOrdersPage />
            </RoleProtected>
          }
        />

        {/* LEGACY: /dashboard đã được đặt public ở trên để RoleHome phân luồng khi đã login */}
      </Route>

      {/* ==================== UNKNOWN ROUTE ==================== */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
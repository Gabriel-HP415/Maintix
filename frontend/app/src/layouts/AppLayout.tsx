import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { Role } from "@/types";

type NavItem = { to: string; label: string; icon: string; roles?: Role[]; sub?: NavItem[] };

// Navigation is role-aware: each item declares which roles can see it. If
// `roles` is omitted the item is visible to everyone authenticated.

const navItems: NavItem[] = [
  // ==================== 3 WORKFLOWS ====================

  // Dashboard: tất cả user đã đăng nhập
  { to: "/dashboard", label: "Dashboard", icon: "dashboard" },

  // ==================== ADMIN + MANAGER + TECHNICIAN ====================

  {
    to: "/equipment",
    label: "Equipment",
    icon: "precision_manufacturing",
    roles: ["ADMIN", "MANAGER", "TECHNICIAN"],
  },

  {
    to: "/maintenance",
    label: "Maintenance",
    icon: "build",
    roles: ["ADMIN", "MANAGER", "TECHNICIAN"],
  },

  // ==================== WORK ORDERS ====================

  {
    to: "/work-orders",
    label: "Work Orders",
    icon: "assignment",
    roles: ["ADMIN", "MANAGER", "TECHNICIAN", "EMPLOYEE"],
  },

  // ==================== INVENTORY ====================

  {
    to: "/inventory",
    label: "Inventory",
    icon: "inventory_2",
    roles: ["ADMIN", "MANAGER", "WAREHOUSE_STAFF", "TECHNICIAN"],
    sub: [
      {
        to: "/inventory",
        label: "Spare Parts",
        icon: "inventory_2",
        roles: ["ADMIN", "MANAGER", "WAREHOUSE_STAFF", "TECHNICIAN"],
      },
      {
        to: "/purchase-orders",
        label: "Purchase Orders",
        icon: "receipt_long",
        roles: ["ADMIN", "MANAGER", "WAREHOUSE_STAFF"],
      },
      {
        to: "/suppliers",
        label: "Suppliers",
        icon: "store",
        roles: ["ADMIN", "MANAGER", "WAREHOUSE_STAFF"],
      },
    ],
  },

  // ==================== ADMIN WORKFLOW ====================

  {
    to: "/departments",
    label: "Departments",
    icon: "groups",
    roles: ["ADMIN", "MANAGER"],
  },

  {
    to: "/users",
    label: "Employees",
    icon: "badge",
    roles: ["ADMIN"],
  },

  {
    to: "/reports",
    label: "Reports",
    icon: "analytics",
    roles: ["ADMIN", "MANAGER"],
  },

  {
    to: "/inventory-dashboard",
    label: "Inventory Dashboard",
    icon: "dashboard",
    roles: ["ADMIN", "MANAGER", "WAREHOUSE_STAFF"],
  },

  // ==================== TECHNICIAN ====================

  {
    to: "/pm-calendar",
    label: "PM Calendar",
    icon: "calendar_month",
    roles: ["ADMIN", "MANAGER", "TECHNICIAN"],
  },
];

const bottomNav = [
  { to: "#", label: "Notifications", icon: "notifications", badge: "3" },
  { to: "/settings", label: "Settings", icon: "settings", roles: ["ADMIN"] }
] as Array<{ to: string; label: string; icon: string; badge?: string; roles?: Role[] }>;

function canSee(item: { roles?: Role[] }, role: Role | undefined): boolean {
  if (!item.roles || item.roles.length === 0) return true;
  if (!role) return false;
  return item.roles.includes(role);
}

export default function AppLayout() {
  const [open, setOpen] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const role = user?.role as Role | undefined;
  const filteredNav = navItems.filter((n) => canSee(n, role));
  const filteredBottom = bottomNav.filter((n) => canSee(n, role));

  return (
    <div className="bg-background text-on-surface font-body-md h-screen flex overflow-hidden">
      {/* Sidebar — preserving dashboard design */}
      <aside
        className={`fixed left-0 top-0 h-screen w-60 bg-sidebar-bg border-r border-outline-variant shadow-sm flex flex-col z-20 transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        <div className="p-gutter border-b border-surface-container/10 flex items-center gap-3">
          <img
            alt="Maintix Logo"
            className="w-8 h-8 rounded"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuCbawoWmMf63N5UDVwsvrKov-rzUUIRFuJg0AFLDCzoEFxDNYZft4L5enwZV0ECu0zK3_CQe5zfpvYHTwWZcKrSFr2kKoBG7OiFW5k2MNHfA6pXF7RNOJh-iHfqPt2vRAiYvBEddODM2k3rDXcS5vS6jcPRLIDOTRwQLpNvlfnyMlgAS0JBO1Q20nP2kZ5thruAHzQf9yKcmHT38iqTcda7wXycstCpzhICIdpY6Ote8xJFWysSS90hUg"
          />
          <div>
            <h1 className="font-headline-sm text-headline-sm font-bold text-white">Maintix</h1>
            <p className="font-caption text-caption text-text-secondary">Enterprise CMMS</p>
          </div>
        </div>

        
        <div className="p-4">
  {user?.role !== "WAREHOUSE_STAFF" && (
    <button
      onClick={() => navigate("/work-orders")}
      className="w-full bg-primary-container hover:bg-primary-hover text-on-primary font-button text-button py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors active:scale-95 duration-150 shadow-sm"
    >
      <span
        className="material-symbols-outlined"
        style={{ fontVariationSettings: "'FILL' 1" }}
      >
        add
      </span>

      {user?.role === "EMPLOYEE" ? "Report Failure" : "New Work Order"}
    </button>
  )}
</div>

        <nav className="flex-1 overflow-y-auto py-2">
          <ul className="space-y-1">
            {filteredNav.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  end={!n.sub}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 transition-colors active:scale-95 duration-150 border-l-4 ${
                      isActive
                        ? "text-white border-l-4 border-primary bg-white/5 font-label-md text-label-md"
                        : "text-text-secondary hover:text-white hover:bg-white/10 font-body-md text-body-md border-l-4 border-transparent"
                    }`
                  }
                >
                  <span className="material-symbols-outlined">{n.icon}</span>
                  {n.label}
                </NavLink>
                {n.sub && n.sub.some((s) => canSee(s, role)) && (
                  <ul className="ml-8 mt-1 space-y-1">
                    {n.sub.filter((s) => canSee(s, role)).map((s) => (
                      <li key={s.to}>
                        <NavLink
                          to={s.to}
                          className={({ isActive }) =>
                            `flex items-center gap-2 px-3 py-2 text-caption font-caption rounded transition-colors ${
                              isActive
                                ? "text-white bg-white/10"
                                : "text-text-secondary hover:text-white hover:bg-white/5"
                            }`
                          }
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>{s.icon}</span>
                          {s.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-auto pt-2 border-t border-surface-container/10 pb-4">
          <ul className="space-y-1">
            {filteredBottom.map((n) => (
              <li key={n.label}>
                <NavLink
                  to={n.to}
                  end
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 transition-colors active:scale-95 duration-150 border-l-4 ${
                      isActive
                        ? "text-white border-l-4 border-primary bg-white/5 font-label-md text-label-md"
                        : "text-text-secondary hover:text-white hover:bg-white/10 font-body-md text-body-md border-l-4 border-transparent"
                    }`
                  }
                >
                  <span className="material-symbols-outlined">{n.icon}</span>
                  {n.label}
                  {n.badge && (
                    <span className="ml-auto bg-primary-container text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {n.badge}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
            <li>
              <button
                onClick={handleLogout}
                className="w-full text-left flex items-center gap-3 px-4 py-3 text-text-secondary hover:text-white hover:bg-white/10 transition-colors font-body-md text-body-md border-l-4 border-transparent"
              >
                <span className="material-symbols-outlined">logout</span>
                Sign Out
              </button>
            </li>
          </ul>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 md:ml-60 transition-all duration-300">
        {/* TopNavBar — preserving dashboard design */}
        <header className="bg-surface shadow-sm h-16 px-gutter flex justify-between items-center z-10 sticky top-0 border-b border-border-subtle">
          <button
            className="md:hidden text-on-surface p-2 rounded-lg hover:bg-surface-container-low"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
          <div className="flex-1 max-w-md hidden sm:block ml-4 md:ml-0">
            <div className="relative">
              <span
                className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
                style={{ fontSize: 20 }}
              >
                search
              </span>
              <input
                className="w-full pl-10 pr-4 py-2 bg-surface-container-low border border-border-subtle rounded-lg text-body-md font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/50 focus:border-primary-container transition-shadow"
                placeholder="Search equipment, work orders..."
                type="text"
              />
            </div>
          </div>
          <div className="flex items-center gap-4 ml-auto">
            <div className="hidden lg:flex items-center gap-2">
              <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-full transition-all duration-200">
                <span className="material-symbols-outlined">mail</span>
              </button>
              <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-full transition-all duration-200">
                <span className="material-symbols-outlined">contrast</span>
              </button>
              <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-full transition-all duration-200">
                <span className="material-symbols-outlined">language</span>
              </button>
              <button className="p-2 text-on-surface-variant hover:bg-surface-container-low rounded-full transition-all duration-200 relative">
                <span className="material-symbols-outlined">notifications</span>
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
              </button>
            </div>
            <button className="hidden sm:flex bg-white border border-border-subtle hover:bg-surface-container-low text-text-primary font-button text-button py-1.5 px-3 rounded-lg items-center gap-2 transition-colors">
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
              Quick Create
            </button>
            <div className="h-8 w-px bg-border-subtle hidden sm:block mx-2"></div>
            <span className="hidden md:flex flex-col items-end leading-tight">
              <span className="text-body-md text-text-primary">{user?.fullName}</span>
              <span className="font-caption text-caption text-text-secondary">{user?.role}</span>
            </span>
            <button className="flex items-center gap-2 focus:outline-none rounded-full ring-2 ring-transparent focus:ring-primary-container/30">
              {user?.avatarUrl ? (
                <img className="w-8 h-8 rounded-full object-cover border border-border-subtle" src={user.avatarUrl} alt={user.fullName} />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary-container text-white flex items-center justify-center font-label-md text-label-md">
                  {user?.fullName?.[0] || "?"}
                </div>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-gutter lg:p-container-margin bg-background">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
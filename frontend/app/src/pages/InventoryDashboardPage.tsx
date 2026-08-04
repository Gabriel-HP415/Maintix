import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Link } from "react-router-dom";

interface InventoryStats { totalSkus: number; totalUnits: number; totalValue: number; lowStockCount: number }
interface LowStock { id: string; sku: string; name: string; quantityOnHand: number; reorderPoint: number; unitCost?: number }

export default function InventoryDashboardPage() {
  const stats = useQuery({
    queryKey: ["inventory", "stats"],
    queryFn: async () => (await api.get<InventoryStats>("/inventory/stats")).data
  });
  const lowStock = useQuery({
    queryKey: ["inventory", "low-stock"],
    queryFn: async () => (await api.get<LowStock[]>("/inventory/low-stock")).data
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-stack-lg">
        <div>
          <h2 className="font-headline-md text-headline-md text-text-primary">Inventory Dashboard</h2>
          <p className="font-body-md text-body-md text-text-secondary mt-1">Stock health overview and reorder signals.</p>
        </div>
        <Link to="/inventory" className="px-4 py-2 bg-primary-container text-white rounded-lg font-button text-button hover:bg-primary-hover">
          View Full Inventory →
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-stack-md mb-stack-lg">
        <Kpi label="Total SKUs" value={stats.data?.totalSkus ?? 0} icon="inventory_2" tone="primary" />
        <Kpi label="Total Units" value={stats.data?.totalUnits ?? 0} icon="storage" tone="info" />
        <Kpi label="Total Value" value={`$${(stats.data?.totalValue ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`} icon="payments" tone="success" />
        <Kpi label="Low Stock Alerts" value={stats.data?.lowStockCount ?? 0} icon="warning" tone="warning" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-stack-md">
        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)]">
          <div className="p-4 border-b border-border-subtle">
            <h3 className="font-headline-sm text-headline-sm">Low Stock Alerts</h3>
          </div>
          <div className="p-4">
            {(lowStock.data ?? []).length === 0 ? (
              <p className="text-body-md text-text-secondary text-center py-6">All parts are above their reorder thresholds.</p>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {(lowStock.data ?? []).map((p) => (
                  <li key={p.id} className="py-2 flex items-center justify-between">
                    <div>
                      <p className="font-label-md text-label-md">{p.name}</p>
                      <p className="font-caption text-caption text-text-secondary">{p.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-label-md text-error">{p.quantityOnHand} units</p>
                      <p className="font-caption text-caption text-text-secondary">Reorder at {p.reorderPoint}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4">
          <h3 className="font-headline-sm text-headline-sm mb-3">Inventory Health</h3>
          <HealthBar label="Healthy Stock" percent={stats.data && stats.data.totalSkus > 0 ? ((stats.data.totalSkus - stats.data.lowStockCount) / stats.data.totalSkus) * 100 : 100} color="bg-success" />
          <HealthBar label="Low / Reorder" percent={stats.data && stats.data.totalSkus > 0 ? (stats.data.lowStockCount / stats.data.totalSkus) * 100 : 0} color="bg-warning" />
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, icon, tone }: { label: string; value: string | number; icon: string; tone: "primary"|"info"|"success"|"warning" }) {
  const map = {
    primary: "bg-primary-fixed/30 text-primary",
    info: "bg-info/10 text-info",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning"
  } as const;
  return (
    <div className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-4 flex justify-between items-start">
      <div>
        <p className="font-label-md text-label-md text-text-secondary">{label}</p>
        <h3 className="font-headline-lg text-headline-lg text-text-primary mt-1">{value}</h3>
      </div>
      <div className={`p-2 rounded-lg ${map[tone]}`}><span className="material-symbols-outlined">{icon}</span></div>
    </div>
  );
}
function HealthBar({ label, percent, color }: { label: string; percent: number; color: string }) {
  return (
    <div className="mb-3">
      <div className="flex justify-between mb-1">
        <span className="font-label-md text-label-md">{label}</span>
        <span className="font-caption text-caption text-text-secondary">{percent.toFixed(0)}%</span>
      </div>
      <div className="w-full bg-surface-container-high rounded-full h-2">
        <div className={`${color} h-2 rounded-full`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";

interface ReportOverview {
  totalParts: number;
  lowStockCount: number;
}

interface PartDto {
  id: string;
  sku: string;
  name: string;
  quantityOnHand: number;
  reorderPoint: number;
  unitCost?: number;
  location?: string;
}

export default function WarehouseDashboard() {
  const overview = useQuery<ReportOverview>({
    queryKey: ["report-overview"],
    queryFn: async () => (await api.get<ReportOverview>("/reports/overview")).data
  });

  const parts = useQuery<{ content: PartDto[] }>({
    queryKey: ["warehouse-parts"],
    queryFn: async () => (await api.get("/inventory?size=200")).data
  });

  const allParts = parts.data?.content ?? [];
  const lowStock = allParts.filter((p) => p.quantityOnHand <= p.reorderPoint);
  const outOfStock = allParts.filter((p) => p.quantityOnHand === 0);
  const totalValue = allParts.reduce(
    (sum, p) => sum + (p.unitCost ?? 0) * (p.quantityOnHand ?? 0),
    0
  );

  return (
    <div className="p-container-margin max-w-container-max mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-md mb-xl">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Inventory Health</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Stock levels and procurement status.
          </p>
        </div>
        <div className="flex gap-sm">
          <Link to="/purchase-orders" className="bg-surface-container text-on-surface font-label-md text-label-md px-md py-sm rounded-lg border border-outline-variant hover:bg-surface-container-high transition-colors flex items-center gap-sm">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>add</span>
            Create purchase order
          </Link>
          <Link to="/inventory" className="bg-primary text-on-primary font-label-md text-label-md px-md py-sm rounded-lg hover:bg-primary-hover transition-colors flex items-center gap-sm shadow-sm">
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>inventory_2</span>
            Add stock
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-md mb-lg">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm">
          <span className="font-label-md text-label-md text-secondary">Total Stocked Items</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{allParts.length}</span>
          <span className="font-caption text-caption text-primary">SKUs tracked</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-warning" />
          <span className="font-label-md text-label-md text-secondary">Low Stock</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">{lowStock.length}</span>
          <span className="font-caption text-caption text-secondary">Require review</span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-error" />
          <span className="font-label-md text-label-md text-secondary">Out of Stock</span>
          <span className="font-headline-lg text-headline-lg text-error">{outOfStock.length}</span>
          <span className="font-caption text-caption text-error flex items-center gap-xs">
            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>priority_high</span>
            Critical production risk
          </span>
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-md flex flex-col gap-sm">
          <span className="font-label-md text-label-md text-secondary">Inventory Value</span>
          <span className="font-headline-lg text-headline-lg text-on-surface">
            ${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
          <span className="font-caption text-caption text-secondary">At cost</span>
        </div>
      </div>

      {/* Low stock table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-lg overflow-hidden">
        <div className="p-md border-b border-outline-variant bg-surface-bright flex justify-between items-center">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-warning">warning</span>
            <h3 className="font-headline-md text-headline-md text-on-surface">Low stock items — action required</h3>
          </div>
        </div>
        {lowStock.length === 0 ? (
          <p className="p-md font-body-md text-body-md text-on-surface-variant text-center">All stock levels healthy.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant font-label-md text-label-md text-secondary">
                  <th className="p-sm pl-md font-semibold">Part Name</th>
                  <th className="p-sm font-semibold">SKU</th>
                  <th className="p-sm font-semibold text-right">On Hand</th>
                  <th className="p-sm font-semibold text-right">Min</th>
                  <th className="p-sm pr-md font-semibold text-center">Status</th>
                </tr>
              </thead>
              <tbody className="font-body-sm text-body-sm divide-y divide-outline-variant">
                {lowStock.slice(0, 20).map((p) => (
                  <tr key={p.id} className="hover:bg-surface-bright transition-colors">
                    <td className="p-sm pl-md font-medium text-on-surface">{p.name}</td>
                    <td className="p-sm font-caption text-caption text-secondary">{p.sku}</td>
                    <td className={`p-sm text-right font-caption text-caption ${p.quantityOnHand === 0 ? "text-error font-bold" : "text-on-surface"}`}>
                      {p.quantityOnHand}
                    </td>
                    <td className="p-sm text-right font-caption text-caption text-secondary">{p.reorderPoint}</td>
                    <td className="p-sm pr-md text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-caption text-caption ${
                        p.quantityOnHand === 0
                          ? "bg-error-container text-on-error-container"
                          : "bg-[#fef3c7] text-[#92400e]"
                      }`}>
                        {p.quantityOnHand === 0 ? "Out of Stock" : "Low Stock"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
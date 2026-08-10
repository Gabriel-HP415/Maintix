import { Link } from "react-router-dom";

const features = [
  {
    title: "Equipment Management",
    icon: "construction",
    points: [
      "Centralized asset register with lifecycle tracking",
      "QR code for every piece of equipment",
      "Status transitions: Purchase → Installed → Running → Maintenance → Repair → Disposed",
      "Health score and criticality tiering",
      "Manufacturer, model, serial, warranty tracking"
    ]
  },
  {
    title: "Preventive Maintenance",
    icon: "update",
    points: [
      "Schedule PM by daily, weekly, monthly, quarterly, semi-annual or annual frequency",
      "Automatic Work Order generation when PM is due",
      "Checklist items per PM job",
      "Assigned technician with priority level",
      "Active / inactive scheduling control"
    ]
  },
  {
    title: "Corrective Maintenance",
    icon: "build",
    points: [
      "Employee reports breakdown via QR scan or portal",
      "Manager creates / assigns Work Order",
      "Technician logs diagnosis, parts, time, notes",
      "Photo upload for proof-of-completion",
      "Full audit trail from report to fix"
    ]
  },
  {
    title: "Work Orders",
    icon: "assignment",
    points: [
      "Kanban board with 6 statuses: Backlog → Scheduled → In Progress → Review → Done",
      "Priority and type tagging (Corrective, Preventive, Inspection, Emergency)",
      "Drag-drop board updates",
      "Comments + checklists",
      "Estimated vs actual hours, costs"
    ]
  },
  {
    title: "Inventory & Purchase Orders",
    icon: "inventory_2",
    points: [
      "Spare parts catalog with SKU tracking",
      "Stock-in / stock-out audit trail",
      "Reorder point alerts (low stock)",
      "Supplier directory",
      "Purchase Order workflow: Draft → Submitted → Approved → Ordered → Received"
    ]
  },
  {
    title: "Reports & KPI",
    icon: "analytics",
    points: [
      "MTTR (Mean Time To Repair)",
      "MTBF (Mean Time Between Failures)",
      "Equipment availability %",
      "Maintenance cost trends",
      "Top failing equipment ranking",
      "Technician workload"
    ]
  },
  {
    title: "QR Code Reporting",
    icon: "qr_code_scanner",
    points: [
      "Every equipment gets a unique QR code",
      "Scan → identify equipment → submit breakdown",
      "Photo upload from phone",
      "No login required to report",
      "Manager gets notified instantly"
    ]
  },
  {
    title: "Multi-Tenant by Default",
    icon: "apartment",
    points: [
      "Organization-based data isolation",
      "Five roles: Admin, Manager, Technician, Warehouse, Employee",
      "Role-based dashboards",
      "Role-based menu visibility",
      "JWT with organization claim"
    ]
  },
  {
    title: "Real-time Notifications",
    icon: "notifications",
    points: [
      "WebSocket STOMP integration",
      "New breakdown alerts",
      "Work Order assignment notifications",
      "PM due alerts",
      "Low inventory warnings"
    ]
  }
];

export default function FeaturesPage() {
  return (
    <div className="max-w-container-max mx-auto px-lg py-xxl">
      <header className="text-center mb-xl">
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-md">
          Everything you need to keep your operation running
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
          Maintix is built for factories, facilities, and fleets that can't afford downtime.
          Every feature is designed around a real maintenance workflow.
        </p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-md">
        {features.map((f) => (
          <div key={f.title} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-md mb-md">
              <div className="w-10 h-10 bg-primary-container text-on-primary-container rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{f.icon}</span>
              </div>
              <h2 className="font-headline-md text-headline-md text-on-surface">{f.title}</h2>
            </div>
            <ul className="space-y-sm">
              {f.points.map((p) => (
                <li key={p} className="flex items-start gap-sm font-body-sm text-body-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-primary" style={{ fontSize: 18 }}>check</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="text-center mt-xl">
        <Link to="/register" className="inline-block bg-primary text-on-primary px-xl py-md rounded-full font-label-md text-label-md hover:bg-primary-hover transition-colors shadow-sm">
          Try Maintix free
        </Link>
      </div>
    </div>
  );
}
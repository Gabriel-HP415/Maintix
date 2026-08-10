const faqs = [
  {
    q: "How long does the free trial last?",
    a: "14 days. You get full access to every feature — no credit card required. After the trial you can keep using it or upgrade."
  },
  {
    q: "Can I import my existing equipment list?",
    a: "Yes. You can add equipment one by one through the UI, or use our bulk import API. CSV import is on the roadmap."
  },
  {
    q: "How does QR code reporting work?",
    a: "Every equipment item gets a unique QR code. Print and stick it on the machine. Anyone who scans it can submit a breakdown report — even without logging in. The report goes straight to your manager."
  },
  {
    q: "Is my data isolated from other organizations?",
    a: "Absolutely. Every record (equipment, work orders, inventory, etc.) is tagged with your organization ID. Our backend filters all queries by tenant — your data is invisible to other organizations."
  },
  {
    q: "What roles does Maintix support?",
    a: "Five roles: Admin (full control), Manager (equipment, WO, PM), Technician (assigned work), Warehouse (inventory, PO), Employee (report breakdown, view own requests)."
  },
  {
    q: "Does Maintix support multiple sites?",
    a: "Yes. Each site is a department in your organization. Equipment, technicians, and parts can be assigned per department."
  },
  {
    q: "Can I run Maintix on-premise?",
    a: "Yes, our Enterprise plan includes an on-premise deployment option. Contact sales for details."
  },
  {
    q: "How is data stored?",
    a: "PostgreSQL with daily backups. Files (photos, attachments) are stored in MinIO / S3-compatible object storage."
  }
];

export default function FaqPage() {
  return (
    <div className="max-w-container-max mx-auto px-lg py-xxl">
      <header className="text-center mb-xl">
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-md">Frequently Asked Questions</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">
          Everything you need to know about Maintix.
        </p>
      </header>
      <div className="max-w-3xl mx-auto space-y-md">
        {faqs.map((f) => (
          <details key={f.q} className="bg-surface-container-lowest border border-outline-variant rounded-lg p-lg group">
            <summary className="cursor-pointer flex items-center justify-between font-headline-md text-headline-md text-on-surface list-none">
              <span>{f.q}</span>
              <span className="material-symbols-outlined text-secondary group-open:rotate-180 transition-transform">expand_more</span>
            </summary>
            <p className="mt-md font-body-md text-body-md text-on-surface-variant">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
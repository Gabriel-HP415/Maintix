import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";

interface PublicEquipment {
  id: string;
  assetTag: string;
  name: string;
  manufacturer?: string;
  model?: string;
  status: string;
  location?: string;
  imageUrl?: string;
}

const PRIORITY_OPTS = [
  { value: "low",      label: "Low — Routine" },
  { value: "medium",   label: "Medium — Attention needed" },
  { value: "high",     label: "High — Urgent repair" },
  { value: "critical", label: "Critical — Halts production" }
];

export default function EquipmentReportPage() {
  const { assetTag } = useParams<{ assetTag: string }>();
  const [priority, setPriority] = useState("medium");
  const [description, setDescription] = useState("");
  const [reporterName, setReporterName] = useState("");
  const [reporterPhone, setReporterPhone] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: equipment, isLoading } = useQuery<PublicEquipment>({
    queryKey: ["public-equipment", assetTag],
    queryFn: async () =>
      (await axios.get(`/api/public/equipment/by-asset-tag/${encodeURIComponent(assetTag ?? "")}`)).data,
    enabled: !!assetTag,
    retry: false
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await axios.post(`/api/public/equipment/${equipment?.id}/breakdown`, {
        problemDescription: description,
        priority,
        reporterName,
        reporterPhone,
        reporterEmail,
        imageUrl: photoUrl ?? undefined
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPhotoUrl(reader.result as string);
    reader.readAsDataURL(file);
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-bright flex items-center justify-center">
        <span className="material-symbols-outlined text-primary text-5xl animate-spin">progress_activity</span>
      </div>
    );
  }

  if (!equipment) {
    return (
      <div className="min-h-screen bg-surface-bright flex items-center justify-center p-md">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-xl text-center max-w-md">
          <span className="material-symbols-outlined text-error text-[48px]">error</span>
          <h1 className="font-headline-md text-headline-md text-on-surface mt-sm mb-xs">Equipment not found</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            The asset tag <span className="font-mono">{assetTag}</span> is not registered in our system.
          </p>
          <Link to="/" className="mt-md inline-block text-primary hover:underline">
            Go to homepage
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-surface-bright flex items-center justify-center p-md">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-xl text-center max-w-md">
          <div className="w-20 h-20 bg-success-container rounded-full flex items-center justify-center mx-auto mb-md">
            <span className="material-symbols-outlined filled text-[40px] text-success">check_circle</span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface mb-xs">Report Submitted</h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Thank you. The maintenance team has been notified about{" "}
            <span className="font-medium">{equipment.name}</span>. A technician will follow up.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-surface-bright text-on-surface antialiased min-h-screen">
      <header className="flex items-center px-md h-16 border-b border-outline-variant bg-surface-container-lowest sticky top-0 z-10">
        <Link to="/" className="mr-md text-on-surface-variant hover:text-on-surface transition-colors p-xs rounded-full inline-flex items-center">
          <span className="material-symbols-outlined">arrow_back</span>
        </Link>
        <h1 className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface">
          Report a Problem
        </h1>
        <span className="ml-auto font-caption text-caption text-on-surface-variant hidden sm:block">
          Powered by Maintix
        </span>
      </header>

      <main className="max-w-md mx-auto min-h-screen flex flex-col">
        {/* Equipment identification */}
        <div className="p-md flex-1 flex flex-col gap-lg">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md flex flex-col gap-md">
            <div className="flex gap-md items-start">
              <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-surface-container flex items-center justify-center border border-outline-variant">
                {equipment.imageUrl ? (
                  <img src={equipment.imageUrl} className="w-full h-full object-cover" alt={equipment.name} />
                ) : (
                  <span className="material-symbols-outlined text-3xl text-on-surface-variant">precision_manufacturing</span>
                )}
              </div>
              <div className="flex-1 pt-xs">
                <h2 className="font-headline-md text-headline-md text-on-surface leading-tight mb-xs">{equipment.name}</h2>
                <span className="font-caption text-caption text-on-secondary-container bg-secondary-container px-2 py-1 rounded-sm inline-block">
                  Code: {equipment.assetTag}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-md pt-sm border-t border-outline-variant mt-sm">
              <div className="flex flex-col gap-xs">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Location</span>
                <div className="flex items-center gap-sm">
                  <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 18 }}>location_on</span>
                  <span className="font-body-md text-body-md text-on-surface font-medium">{equipment.location ?? "—"}</span>
                </div>
              </div>
              <div className="flex flex-col gap-xs">
                <span className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">Status</span>
                <div className="flex items-center gap-sm">
                  <span className="material-symbols-outlined text-primary" style={{ fontSize: 18, fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  <span className="font-body-md text-body-md text-on-surface font-medium">{equipment.status}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-surface-container-lowest border border-outline-variant rounded-xl p-md flex flex-col gap-md">
            <div className="flex items-center gap-sm border-b border-outline-variant pb-sm mb-sm">
              <span className="material-symbols-outlined text-error">report</span>
              <h3 className="font-headline-md text-headline-md text-on-surface">Report a Problem</h3>
            </div>

            {error && (
              <div className="p-md bg-error-container text-on-error-container rounded-lg flex items-start gap-sm">
                <span className="material-symbols-outlined">error</span>
                <p className="font-body-sm text-body-sm">{error}</p>
              </div>
            )}

            <div className="flex flex-col gap-xs">
              <label className="font-label-md text-label-md text-on-surface-variant">Priority Level</label>
              <div className="relative">
                <select
                  className="w-full appearance-none bg-surface-bright border border-outline-variant text-on-surface font-body-md text-body-md rounded-lg px-md py-sm focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none transition-shadow"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {PRIORITY_OPTS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-md top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">expand_more</span>
              </div>
            </div>

            <div className="flex flex-col gap-xs">
              <label className="font-label-md text-label-md text-on-surface-variant">Problem Description</label>
              <textarea
                className="w-full bg-surface-bright border border-outline-variant text-on-surface font-body-md text-body-md rounded-lg px-md py-sm focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none resize-none transition-shadow"
                placeholder="Briefly describe the issue, strange noises, leaks, or visual damage observed..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface-variant">Your Name</label>
                <input
                  type="text"
                  className="w-full bg-surface-bright border border-outline-variant text-on-surface font-body-md text-body-md rounded-lg px-md py-sm focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none transition-shadow"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-xs">
                <label className="font-label-md text-label-md text-on-surface-variant">Phone (optional)</label>
                <input
                  type="tel"
                  className="w-full bg-surface-bright border border-outline-variant text-on-surface font-body-md text-body-md rounded-lg px-md py-sm focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none transition-shadow"
                  value={reporterPhone}
                  onChange={(e) => setReporterPhone(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-col gap-xs">
              <label className="font-label-md text-label-md text-on-surface-variant">Email (optional)</label>
              <input
                type="email"
                className="w-full bg-surface-bright border border-outline-variant text-on-surface font-body-md text-body-md rounded-lg px-md py-sm focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none transition-shadow"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-xs">
              <label className="font-label-md text-label-md text-on-surface-variant">Attach Photo</label>
              <label className="w-full border-2 border-dashed border-outline-variant bg-surface-container-low rounded-lg py-lg flex flex-col items-center justify-center gap-sm text-secondary hover:bg-surface-container transition-colors cursor-pointer">
                {photoUrl ? (
                  <>
                    <img src={photoUrl} className="w-20 h-20 object-cover rounded" alt="preview" />
                    <span className="font-label-md text-label-md">Photo attached — tap to change</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[32px]">add_a_photo</span>
                    <span className="font-label-md text-label-md">Tap to capture or upload</span>
                  </>
                )}
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-on-primary font-label-md text-label-md py-sm rounded-lg flex items-center justify-center gap-sm hover:bg-primary-hover transition-colors active:scale-[0.98] transform duration-150 shadow-sm disabled:opacity-50"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>send</span>
              {submitting ? "Submitting..." : "Submit Report"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
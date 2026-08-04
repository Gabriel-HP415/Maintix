import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AppSettingDto } from "@/types";
import { useApiMutation } from "@/hooks/useApiMutation";
import { pushToast } from "@/components";

const SECTION = [
  { id: "org", label: "Organization", icon: "apartment" },
  { id: "smtp", label: "Email (SMTP)", icon: "mail" },
  { id: "storage", label: "File Storage", icon: "cloud" },
  { id: "ops", label: "Operations", icon: "settings_suggest" },
] as const;

export default function SystemSettingsPage() {
  const s = useQuery({
    queryKey: ["settings"],
    queryFn: async () => (await api.get<AppSettingDto>("/settings")).data,
  });
  const [active, setActive] = useState<typeof SECTION[number]["id"]>("org");

  return (
    <div>
      <div className="mb-stack-lg">
        <h2 className="font-headline-md text-headline-md text-text-primary">System Settings</h2>
        <p className="font-body-md text-body-md text-text-secondary mt-1">Manage organization profile, integrations, and platform preferences.</p>
      </div>

      {s.isLoading && <p className="text-text-secondary">Loading settings…</p>}
      {s.error && <p className="text-error">Couldn't load settings.</p>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-stack-md">
        <aside className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-2 h-fit">
          {SECTION.map((it, i) => (
            <button
              key={it.id}
              onClick={() => setActive(it.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left w-full ${active === it.id ? "bg-primary-fixed-dim/30 text-primary-container font-label-md" : "text-text-secondary hover:bg-surface-container-low"}`}
            >
              <span className="material-symbols-outlined">{it.icon}</span>
              {it.label}
            </button>
          ))}
        </aside>

        <div className="lg:col-span-2 space-y-stack-md">
          {s.data && active === "org" && <OrgForm dto={s.data} />}
          {s.data && active === "smtp" && <SmtpForm dto={s.data} />}
          {s.data && active === "storage" && <StorageForm dto={s.data} />}
          {s.data && active === "ops" && <OpsForm dto={s.data} />}
        </div>
      </div>
    </div>
  );
}

function SettingsSection({ title, children, footer }: { title: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-border-subtle shadow-[0px_4px_12px_rgba(0,0,0,0.05)] p-6">
      <h3 className="font-headline-sm text-headline-sm mb-4">{title}</h3>
      <div className="grid grid-cols-2 gap-4">{children}</div>
      <div className="mt-4 flex justify-end">{footer}</div>
    </section>
  );
}

function Field({ label, children, className, hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <div className={className}>
      <label className="block font-label-md text-label-md text-text-primary mb-1">{label}</label>
      {children}
      {hint && <p className="mt-1 text-caption text-text-secondary">{hint}</p>}
    </div>
  );
}

function useSave() {
  return useApiMutation<AppSettingDto, AppSettingDto>(async (v) => (await api.put<AppSettingDto>("/settings", v)).data, {
    invalidate: [["settings"]],
    successTitle: "Settings saved",
    errorTitle: "Could not save settings",
  });
}

function OrgForm({ dto }: { dto: AppSettingDto }) {
  const [orgName, setOrgName] = useState(dto.orgName);
  const [adminEmail, setAdminEmail] = useState(dto.adminEmail ?? "");
  const [tz, setTz] = useState(dto.timezone);
  const [loc, setLoc] = useState(dto.locale);
  const save = useSave();
  return (
    <SettingsSection title="Organization" footer={
      <button onClick={() => save.mutate({ ...dto, orgName, adminEmail, timezone: tz, locale: loc })} disabled={save.isPending} className="px-4 py-2 bg-primary-container text-white rounded-lg hover:bg-primary-hover font-button text-button disabled:opacity-60">
        {save.isPending ? "Saving…" : "Save"}
      </button>
    }>
      <Field label="Organization name"><input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Admin email"><input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Timezone"><input value={tz} onChange={(e) => setTz(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Locale"><input value={loc} onChange={(e) => setLoc(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
    </SettingsSection>
  );
}

function SmtpForm({ dto }: { dto: AppSettingDto }) {
  const [host, setHost] = useState(dto.smtpHost ?? "");
  const [port, setPort] = useState<number | undefined>(dto.smtpPort ?? undefined);
  const [user, setUser] = useState(dto.smtpUsername ?? "");
  const [password, setPassword] = useState("");
  const [tls, setTls] = useState(dto.smtpTls ?? true);
  const save = useSave();
  return (
    <SettingsSection title="Email (SMTP)" footer={
      <div className="flex gap-2">
        <button onClick={() => pushToast({ kind: "info", title: "Test email queued", description: "In production this dispatches via Spring's JavaMailSender." })} className="px-4 py-2 border border-border-subtle rounded-lg hover:bg-surface-container-low font-button text-button">Send test</button>
        <button onClick={() => save.mutate({ ...dto, smtpHost: host, smtpPort: port, smtpUsername: user, smtpPassword: password || undefined, smtpTls: tls })} disabled={save.isPending} className="px-4 py-2 bg-primary-container text-white rounded-lg hover:bg-primary-hover font-button text-button disabled:opacity-60">
          {save.isPending ? "Saving…" : "Save"}
        </button>
      </div>
    }>
      <Field label="SMTP host"><input value={host} onChange={(e) => setHost(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Port"><input type="number" value={port ?? ""} onChange={(e) => setPort(e.target.value ? Number(e.target.value) : undefined)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Username"><input value={user} onChange={(e) => setUser(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Password"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="•••••••" className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Security" className="col-span-2">
        <label className="inline-flex items-center gap-2"><input type="checkbox" checked={tls} onChange={(e) => setTls(e.target.checked)} className="rounded border-border-subtle" /> Require STARTTLS</label>
      </Field>
    </SettingsSection>
  );
}

function StorageForm({ dto }: { dto: AppSettingDto }) {
  const [provider, setProvider] = useState(dto.storageProvider);
  const [bucket, setBucket] = useState(dto.storageBucket);
  const [endpoint, setEndpoint] = useState(dto.storageEndpoint ?? "");
  const save = useSave();
  return (
    <SettingsSection title="File Storage (MinIO/S3)" footer={
      <button onClick={() => save.mutate({ ...dto, storageProvider: provider, storageBucket: bucket, storageEndpoint: endpoint })} disabled={save.isPending} className="px-4 py-2 bg-primary-container text-white rounded-lg hover:bg-primary-hover font-button text-button disabled:opacity-60">
        {save.isPending ? "Saving…" : "Save"}
      </button>
    }>
      <Field label="Provider">
        <select value={provider} onChange={(e) => setProvider(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg">
          <option>minio</option><option>s3</option>
        </select>
      </Field>
      <Field label="Bucket"><input value={bucket} onChange={(e) => setBucket(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Endpoint" className="col-span-2"><input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
    </SettingsSection>
  );
}

function OpsForm({ dto }: { dto: AppSettingDto }) {
  const [prefix, setPrefix] = useState(dto.workOrderNumberPrefix ?? "WO");
  const [retention, setRetention] = useState(dto.auditLogRetentionDays ?? 90);
  const save = useSave();
  return (
    <SettingsSection title="Operations" footer={
      <button onClick={() => save.mutate({ ...dto, workOrderNumberPrefix: prefix, auditLogRetentionDays: retention })} disabled={save.isPending} className="px-4 py-2 bg-primary-container text-white rounded-lg hover:bg-primary-hover font-button text-button disabled:opacity-60">
        {save.isPending ? "Saving…" : "Save"}
      </button>
    }>
      <Field label="Work-order number prefix" hint="e.g. WO yields WO-1700000000"><input value={prefix} onChange={(e) => setPrefix(e.target.value)} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
      <Field label="Audit log retention (days)" hint="How long to keep inventory movement records"><input type="number" min={1} value={retention} onChange={(e) => setRetention(Number(e.target.value))} className="w-full px-3 py-2 border border-border-subtle rounded-lg" /></Field>
    </SettingsSection>
  );
}

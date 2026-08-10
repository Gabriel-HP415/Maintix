import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

type Step = 1 | 2 | 3 | 4;

const industries = [
  { value: "manufacturing", label: "Manufacturing" },
  { value: "facilities", label: "Facilities Management" },
  { value: "energy", label: "Energy & Utilities" },
  { value: "transportation", label: "Transportation & Fleet" },
  { value: "other", label: "Other" }
];

const empCount = [
  { value: "small", label: "1-50" },
  { value: "medium", label: "51-500" },
  { value: "large", label: "500+" }
];

const teamSizes = [
  { value: "1-5", label: "1 - 5 Technicians" },
  { value: "6-20", label: "6 - 20 Technicians" },
  { value: "21-50", label: "21 - 50 Technicians" },
  { value: "50+", label: "50+ Technicians" }
];

const equipCounts = [
  { value: "under100", label: "Under 100" },
  { value: "100-500", label: "100 - 500" },
  { value: "500-2000", label: "500 - 2,000" },
  { value: "2000+", label: "2,000+" }
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { login: doLogin } = useAuth();
  const [step, setStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form data
  const [orgName, setOrgName] = useState("");
  const [industry, setIndustry] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [adminFullName, setAdminFullName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminPassword, setAdminPassword] = useState("");

  const [employeeCount, setEmployeeCount] = useState("small");
  const [maintTeamSize, setMaintTeamSize] = useState("1-5");

  const [createdOrgSlug, setCreatedOrgSlug] = useState("");

  function nextStep(s: Step) {
    setError(null);
    if (s === 2 && !orgName.trim()) return setError("Organization name is required");
    if (s === 3 && (!adminFullName.trim() || !adminEmail.trim() || adminPassword.length < 12)) {
      return setError("Please fill all admin fields (password must be at least 12 characters)");
    }
    setStep(s);
  }

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    try {
      const payload = {
        organizationName: orgName.trim(),
        industry: industry || undefined,
        phone: phone || undefined,
        address: address || undefined,
        employeeCount,
        maintTeamSize,
        adminFullName: adminFullName.trim(),
        adminEmail: adminEmail.trim().toLowerCase(),
        adminPhone: adminPhone || undefined,
        adminPassword
      };
      const r = await api.post<{
        accessToken: string;
        user: any;
        organization: { slug: string; name: string };
      }>("/auth/register-organization", payload);
      // Persist token then reload so the AuthContext picks up the new token
      // via the standard /auth/refresh + /users/me bootstrap flow.
      const accessToken = r.data.accessToken;
      const user = r.data.user;
      const org = r.data.organization;
      localStorage.setItem("maintix-bootstrap", JSON.stringify({ accessToken, user, organization: org }));
      setCreatedOrgSlug(org.slug);
      setStep(4);
      // Don't auto-reload — let the user click "Go to Dashboard" so they see the success state.
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Registration failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  function goToDashboard() {
    // Pick up the bootstrap token from localStorage, set the in-memory token,
    // then navigate. This is the same trick AuthContext uses on page reload.
    const raw = localStorage.getItem("maintix-bootstrap");
    if (raw) {
      const b = JSON.parse(raw);
      // Reload the page so axios interceptors and AuthContext see the cookie.
      window.location.href = "/dashboard";
    } else {
      navigate("/dashboard", { replace: true });
    }
  }

  return (
    <div className="bg-surface-bright text-on-surface antialiased min-h-screen flex">
      {/* Left column: Branding */}
      <div className="hidden lg:flex lg:w-1/3 xl:w-2/5 bg-surface-container-lowest border-r border-outline-variant flex-col justify-between p-xxl relative overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: "radial-gradient(#191c1e 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
        <div className="relative z-10">
          <div className="font-headline-md text-headline-md font-bold text-primary flex items-center gap-sm mb-xxl">
            <span className="material-symbols-outlined filled text-[32px]">precision_manufacturing</span>
            Maintix
          </div>
          <div className="space-y-lg mt-xl">
            <h1 className="font-headline-lg text-headline-lg text-on-surface">
              Industrial<br />Precision,<br />Scaled.
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant max-w-md">
              Set up your workspace to deploy zero-downtime maintenance protocols across your entire organization.
            </p>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-md p-md bg-surface-container rounded-lg border border-outline-variant mt-xxl">
          <span className="material-symbols-outlined text-secondary">verified_user</span>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Enterprise-grade security standard applied.</p>
        </div>
      </div>

      {/* Right column: Wizard */}
      <div className="w-full lg:w-2/3 xl:w-3/5 flex flex-col justify-center items-center p-md sm:p-xl relative overflow-y-auto">
        <div className="lg:hidden absolute top-md left-md font-headline-md text-headline-md font-bold text-primary flex items-center gap-xs">
          <span className="material-symbols-outlined filled">precision_manufacturing</span>
          Maintix
        </div>
        <div className="w-full max-w-[600px] mt-xl lg:mt-0">
          {/* Stepper */}
          <div className="mb-xxl">
            <div className="flex items-center justify-between relative">
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-[2px] bg-surface-container-highest -z-10" />
              <div
                className="absolute left-0 top-1/2 -translate-y-1/2 h-[2px] bg-primary -z-10 transition-all duration-300"
                style={{ width: `${step === 1 ? 0 : step === 2 ? 33.33 : step === 3 ? 66.66 : 100}%` }}
              />
              {[1, 2, 3].map((s) => (
                <div key={s} className="flex flex-col items-center gap-xs">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-label-md text-label-md transition-colors duration-300 ring-4 ring-surface-bright ${
                      s < step
                        ? "bg-primary text-on-primary"
                        : s === step
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container-highest text-on-surface-variant"
                    }`}
                  >
                    {s < step ? <span className="material-symbols-outlined" style={{ fontSize: 18 }}>check</span> : s}
                  </div>
                  <span
                    className={`font-caption text-caption absolute -bottom-6 whitespace-nowrap ${
                      s <= step ? "text-on-surface" : "text-on-surface-variant"
                    }`}
                  >
                    {s === 1 ? "Company" : s === 2 ? "Admin" : "Setup"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Form container */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-lg sm:p-xl shadow-sm">
            {error && (
              <div className="mb-md p-md bg-error-container text-on-error-container rounded-lg flex items-start gap-sm">
                <span className="material-symbols-outlined">error</span>
                <p className="font-body-sm text-body-sm">{error}</p>
              </div>
            )}

            {step === 1 && (
              <div>
                <div className="mb-lg">
                  <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Company details</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">Enter your organization's primary information to create the workspace.</p>
                </div>
                <div className="space-y-md">
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-md text-label-md text-on-surface">Organization Name</label>
                    <input
                      className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                      placeholder="e.g. Acme Manufacturing Corp"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                    <div className="flex flex-col gap-xs">
                      <label className="font-label-md text-label-md text-on-surface">Industry</label>
                      <div className="relative">
                        <select
                          className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface appearance-none focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                        >
                          <option value="">Select industry...</option>
                          {industries.map((i) => (
                            <option key={i.value} value={i.value}>{i.label}</option>
                          ))}
                        </select>
                        <span className="material-symbols-outlined absolute right-md top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-xs">
                      <label className="font-label-md text-label-md text-on-surface">Corporate Phone</label>
                      <input
                        className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                        placeholder="+1 (555) 000-0000"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-md text-label-md text-on-surface">Headquarters Address</label>
                    <input
                      className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                      placeholder="Street address, City, Country"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                    />
                  </div>
                </div>
                <div className="mt-xl flex justify-end">
                  <button
                    onClick={() => nextStep(2)}
                    className="bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md px-lg py-sm rounded-lg transition-colors flex items-center gap-xs"
                  >
                    Continue to Admin Setup
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <div className="mb-lg">
                  <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Admin account</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">This user will have full administrative control over the Maintix workspace.</p>
                </div>
                <div className="space-y-md">
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-md text-label-md text-on-surface">Full Name</label>
                    <input
                      className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                      placeholder="Jane Doe"
                      value={adminFullName}
                      onChange={(e) => setAdminFullName(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-md text-label-md text-on-surface">Work Email (Admin Login)</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant" style={{ fontSize: 20 }}>mail</span>
                      <input
                        type="email"
                        className="w-full bg-surface-bright border border-outline-variant rounded-lg pl-[40px] pr-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                        placeholder="jane.doe@company.com"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-md text-label-md text-on-surface">Phone (optional)</label>
                    <input
                      className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                      placeholder="+1 (555) 000-0000"
                      value={adminPhone}
                      onChange={(e) => setAdminPhone(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-xs">
                    <label className="font-label-md text-label-md text-on-surface">Password</label>
                    <div className="relative">
                      <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-on-surface-variant" style={{ fontSize: 20 }}>lock</span>
                      <input
                        type="password"
                        className="w-full bg-surface-bright border border-outline-variant rounded-lg pl-[40px] pr-md py-sm font-body-md text-body-md text-on-surface focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                        placeholder="••••••••••••"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                      />
                    </div>
                    <p className="font-caption text-caption text-on-surface-variant mt-xs">Must be at least 12 characters.</p>
                  </div>
                </div>
                <div className="mt-xl flex justify-between items-center">
                  <button
                    onClick={() => nextStep(1)}
                    className="text-on-surface-variant hover:text-on-surface font-label-md text-label-md px-md py-sm rounded-lg hover:bg-surface-container-low transition-colors flex items-center gap-xs"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
                    Back
                  </button>
                  <button
                    onClick={() => nextStep(3)}
                    className="bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md px-lg py-sm rounded-lg transition-colors flex items-center gap-xs"
                  >
                    Continue to Workspace Setup
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <div className="mb-lg">
                  <h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">Operational scale</h2>
                  <p className="font-body-md text-body-md text-on-surface-variant">Help us configure your initial environment capacities.</p>
                </div>
                <div className="space-y-lg">
                  <div className="flex flex-col gap-sm">
                    <label className="font-label-md text-label-md text-on-surface">Total Employees in Organization</label>
                    <div className="grid grid-cols-3 gap-sm">
                      {empCount.map((c) => (
                        <label key={c.value} className="cursor-pointer relative">
                          <input
                            className="peer sr-only"
                            type="radio"
                            name="empCount"
                            value={c.value}
                            checked={employeeCount === c.value}
                            onChange={(e) => setEmployeeCount(e.target.value)}
                          />
                          <div className="w-full p-md border border-outline-variant rounded-lg bg-surface-bright hover:bg-surface-container-low peer-checked:border-primary peer-checked:bg-secondary-container transition-all flex flex-col items-center justify-center text-center gap-xs">
                            <span className="font-headline-md text-headline-md text-on-surface peer-checked:text-primary">{c.label}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                    <div className="flex flex-col gap-xs">
                      <label className="font-label-md text-label-md text-on-surface">Maintenance Team Size</label>
                      <div className="relative">
                        <select
                          className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface appearance-none focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                          value={maintTeamSize}
                          onChange={(e) => setMaintTeamSize(e.target.value)}
                        >
                          {teamSizes.map((t) => (
                            <option key={t.value} value={t.value}>{t.label}</option>
                          ))}
                        </select>
                        <span className="material-symbols-outlined absolute right-md top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-xs">
                      <label className="font-label-md text-label-md text-on-surface">Estimated Equipment Assets</label>
                      <div className="relative">
                        <select
                          className="w-full bg-surface-bright border border-outline-variant rounded-lg px-md py-sm font-body-md text-body-md text-on-surface appearance-none focus:outline-none focus:ring-1 focus:ring-primary-container focus:border-primary-container transition-all"
                          defaultValue="under100"
                          disabled
                        >
                          {equipCounts.map((e) => (
                            <option key={e.value} value={e.value}>{e.label}</option>
                          ))}
                        </select>
                        <span className="material-symbols-outlined absolute right-md top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none">expand_more</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-xl flex justify-between items-center">
                  <button
                    onClick={() => nextStep(2)}
                    className="text-on-surface-variant hover:text-on-surface font-label-md text-label-md px-md py-sm rounded-lg hover:bg-surface-container-low transition-colors flex items-center gap-xs"
                  >
                    <span className="material-symbols-outlined" style={{ fontSize: 18 }}>arrow_back</span>
                    Back
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="bg-on-surface hover:bg-inverse-surface text-inverse-on-surface font-label-md text-label-md px-lg py-sm rounded-lg transition-colors flex items-center gap-xs disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <span className="material-symbols-outlined animate-spin" style={{ fontSize: 18 }}>progress_activity</span>
                        Creating workspace...
                      </>
                    ) : (
                      <>
                        Complete Configuration
                        <span className="material-symbols-outlined" style={{ fontSize: 18 }}>done_all</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="text-center py-xl">
                <div className="w-24 h-24 bg-secondary-container rounded-full flex items-center justify-center mx-auto mb-lg">
                  <span className="material-symbols-outlined filled text-[48px] text-primary">check_circle</span>
                </div>
                <h2 className="font-headline-lg text-headline-lg text-on-surface mb-sm">Workspace Ready</h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant mb-xl max-w-sm mx-auto">
                  Your Maintix environment has been successfully provisioned and is ready for use.
                </p>
                <div className="p-md bg-surface-bright border border-outline-variant rounded-lg mb-xl max-w-sm mx-auto flex items-center gap-md text-left">
                  <div className="w-10 h-10 rounded bg-surface-container-high flex items-center justify-center font-headline-md text-headline-md text-on-surface">
                    {orgName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-label-md text-label-md text-on-surface">{orgName}</p>
                    <p className="font-caption text-caption text-on-surface-variant">Slug: {createdOrgSlug}</p>
                  </div>
                </div>
                <button
                  onClick={goToDashboard}
                  className="bg-primary hover:bg-on-primary-fixed-variant text-on-primary font-label-md text-label-md px-xl py-md rounded-lg transition-colors inline-flex items-center gap-sm"
                >
                  Go to Dashboard
                  <span className="material-symbols-outlined">dashboard</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-lg text-center flex justify-center gap-md">
            <a href="/login" className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors">
              Already have an account? Login
            </a>
            <span className="text-outline-variant">•</span>
            <a href="/faq" className="font-body-sm text-body-sm text-on-surface-variant hover:text-primary transition-colors">
              Help Center
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
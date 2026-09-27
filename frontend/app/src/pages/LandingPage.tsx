import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const features = [
  { icon: "construction", title: "Equipment", desc: "Centralize all asset data, history, and manuals in one secure location." },
  { icon: "update", title: "Preventive Maintenance", desc: "Automate PM schedules to reduce unexpected downtime." },
  { icon: "assignment", title: "Work Orders", desc: "Create, assign, and track work orders from request to completion." },
  { icon: "qr_code_scanner", title: "QR Codes", desc: "Scan assets instantly to view history and create rapid requests." },
  { icon: "inventory_2", title: "Inventory", desc: "Manage spare parts, set low-stock alerts, and track usage." },
  { icon: "analytics", title: "Reports & KPI", desc: "Generate actionable insights on MTTR, MTBF, costs, and performance." }
];

const howItWorks = [
  { num: 1, title: "Register", desc: "Set up your company profile and invite your team." },
  { num: 2, title: "Add Equipment", desc: "Import your assets and organize them by location." },
  { num: 3, title: "Schedule", desc: "Set up automated preventive maintenance plans." },
  { num: 4, title: "Report", desc: "Anyone can report breakdowns via mobile app or QR scan." },
  { num: 5, title: "Assign", desc: "Dispatch technicians and attach necessary parts." },
  { num: 6, title: "Track", desc: "Monitor progress and analyze performance metrics." }
];

export default function LandingPage() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-surface-bright text-on-surface font-body-md text-body-md">
      {/* ==================== TOP BAR ==================== */}
      <header className="sticky top-0 z-40 backdrop-blur bg-surface-bright/85 border-b border-outline-variant">
        <div className="max-w-container-max mx-auto px-lg py-md flex items-center justify-between">
          <Link to="/" className="flex items-center gap-sm">
            <div className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                build_circle
              </span>
            </div>
            <span className="font-headline-sm text-headline-sm text-on-surface">Maintix</span>
          </Link>

          <nav className="hidden md:flex items-center gap-lg">
            <Link to="/features" className="text-on-surface-variant hover:text-on-surface transition-colors">Features</Link>
            <Link to="/pricing" className="text-on-surface-variant hover:text-on-surface transition-colors">Pricing</Link>
            <Link to="/faq" className="text-on-surface-variant hover:text-on-surface transition-colors">FAQ</Link>
          </nav>

          <div className="flex items-center gap-sm">
            {user ? (
              <Link
                to="/dashboard"
                className="bg-primary text-on-primary px-lg py-sm rounded-full font-label-md text-label-md hover:bg-primary-container transition-colors"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-on-surface-variant hover:text-on-surface px-md py-sm rounded-full font-label-md text-label-md transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="bg-primary text-on-primary px-lg py-sm rounded-full font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm"
                >
                  Start Free Trial
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-xxl px-lg max-w-container-max mx-auto text-center md:text-left grid grid-cols-1 md:grid-cols-2 gap-xl items-center">
        <div>
          <h1 className="font-display-xl text-display-xl md:text-display-xl text-on-surface mb-md leading-[72px] tracking-[-0.02em]">
            Manage your equipment. Automate maintenance. Keep your operation running.
          </h1>
          <p className="font-body-lg text-body-lg text-on-surface-variant mb-xl max-w-2xl">
            Maintix helps businesses manage equipment, preventive maintenance, breakdowns, work orders,
            spare parts and maintenance performance in one centralized CMMS platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-md justify-center md:justify-start">
            <Link
              to="/register"
              className="bg-primary text-on-primary px-xl py-md rounded-full font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm text-center"
            >
              Start Free Trial
            </Link>
            <Link
              to="/features"
              className="bg-surface-container text-on-surface px-xl py-md rounded-full font-label-md text-label-md border border-outline-variant hover:bg-surface-container-high transition-colors text-center"
            >
              Explore Features
            </Link>
          </div>
        </div>
        <div className="relative w-full h-[400px] md:h-[600px] rounded-xl overflow-hidden shadow-lg border border-outline-variant bg-surface-container-lowest">
          <img
            className="w-full h-full object-cover"
            alt="Maintix dashboard preview"
            data-alt="Modern enterprise CMMS dashboard with maintenance metrics and work orders"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAn8rlROcNbQhPLjhvZ7wjOsOuXhkOqEa6HpXUQQ6EzKOcVZl7pN0Med7mOeXfMeWX98lYOkn-EgmCj95Q2AN_Dwi3pcj9btUEBxYgxWpWiilTnkDkdO7ArCDcjkTJBORgi7q5hnO2yvHU-GEmMoGyIcon3JrkEwoxqduTQbrHLvhK5Utr_Z7ZseCtCxYK4bN7Moyg3SoPOYytUjTEaUfIEO0TgKKOnsvOHVg_fcVIAbhEsC1qjHh2GDA"
          />
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-xxl px-lg max-w-container-max mx-auto bg-surface-container-low rounded-[32px]">
        <div className="text-center mb-xl">
          <h2 className="font-display-lg text-display-lg text-on-surface mb-sm">Powerful Features for Modern Maintenance</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">Everything you need to streamline your operations.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-md">
          {features.map((f) => (
            <div
              key={f.title}
              className="bg-surface-container-lowest p-lg rounded-lg border border-outline-variant shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="w-12 h-12 bg-primary-container text-on-primary-container rounded-lg flex items-center justify-center mb-md">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{f.icon}</span>
              </div>
              <h3 className="font-headline-md text-headline-md mb-sm text-on-surface">{f.title}</h3>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it Works */}
      <section className="py-xxl px-lg max-w-container-max mx-auto">
        <div className="text-center mb-xl">
          <h2 className="font-display-lg text-display-lg text-on-surface mb-sm">How Maintix Works</h2>
          <p className="font-body-md text-body-md text-on-surface-variant">A streamlined process for efficient maintenance management.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-xl">
          {howItWorks.map((step, idx) => (
            <div
              key={step.num}
              className={[
                "relative pl-xl border-l-2 border-outline-variant pb-xl",
                // Hide left border on last item of each row for visual cleanup
                idx === 3 ? "md:border-l-0 lg:border-l-2 lg:pb-0" : "",
                idx === 4 ? "lg:pb-0" : "",
                idx === 5 ? "border-transparent pb-0" : ""
              ].join(" ")}
            >
              <div className="absolute left-[-17px] top-0 w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-label-md text-label-md border-4 border-surface-bright">
                {step.num}
              </div>
              <h4 className="font-headline-md text-headline-md text-on-surface mb-xs">{step.title}</h4>
              <p className="font-body-sm text-body-sm text-on-surface-variant">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-xxl px-lg max-w-container-max mx-auto">
        <div className="bg-primary text-on-primary rounded-xl p-xl shadow-lg text-center">
          <h2 className="font-display-lg text-display-lg mb-md">Ready to eliminate downtime?</h2>
          <p className="font-body-lg text-body-lg mb-lg opacity-90">
            Join maintenance teams that trust Maintix to keep their operations running.
          </p>
          <Link
            to="/register"
            className="inline-block bg-on-primary text-primary px-xl py-md rounded-full font-label-md text-label-md hover:bg-surface-container transition-colors"
          >
            Start your free trial
          </Link>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="border-t border-outline-variant bg-surface-container-lowest">
        <div className="max-w-container-max mx-auto px-lg py-xl grid grid-cols-1 md:grid-cols-4 gap-lg">
          <div className="md:col-span-2">
            <div className="flex items-center gap-sm mb-sm">
              <div className="w-8 h-8 rounded-md bg-primary text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                  build_circle
                </span>
              </div>
              <span className="font-headline-sm text-headline-sm text-on-surface">Maintix</span>
            </div>
            <p className="text-on-surface-variant max-w-md">
              The CMMS platform that centralizes equipment, maintenance, spare parts, and performance for modern maintenance teams.
            </p>
          </div>

          <div>
            <h5 className="font-label-lg text-label-lg text-on-surface mb-sm">Product</h5>
            <ul className="space-y-xs text-on-surface-variant">
              <li><Link to="/features" className="hover:text-on-surface">Features</Link></li>
              <li><Link to="/pricing" className="hover:text-on-surface">Pricing</Link></li>
              <li><Link to="/faq" className="hover:text-on-surface">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h5 className="font-label-lg text-label-lg text-on-surface mb-sm">Account</h5>
            <ul className="space-y-xs text-on-surface-variant">
              <li><Link to="/login" className="hover:text-on-surface">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-on-surface">Start Free Trial</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-outline-variant">
          <div className="max-w-container-max mx-auto px-lg py-md flex flex-col md:flex-row items-center justify-between gap-sm text-on-surface-variant">
            <p>© {new Date().getFullYear()} Maintix. All rights reserved.</p>
            <p>Built for maintenance teams that keep operations running.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
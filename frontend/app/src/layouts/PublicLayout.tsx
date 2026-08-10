import { Link, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

/**
 * Public-facing layout (Landing / Features / Pricing / FAQ).
 * Top header with brand + Login + Start Free Trial.
 * Bottom footer with legal/contact links.
 */
export default function PublicLayout() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen flex flex-col bg-surface-bright text-on-surface font-body-md">
      {/* Header */}
      <header className="bg-surface-bright border-b border-outline-variant sticky top-0 z-30 backdrop-blur-md bg-surface-bright/80">
        <div className="max-w-container-max mx-auto flex justify-between items-center px-lg py-md">
          <Link to="/" className="flex items-center gap-sm text-primary font-headline-md text-headline-md font-bold">
            <span className="material-symbols-outlined filled text-[28px]">precision_manufacturing</span>
            Maintix
          </Link>
          <nav className="hidden md:flex items-center gap-lg text-body-md font-body-md">
            <Link to="/features" className="text-secondary hover:text-primary transition-colors">Features</Link>
            <Link to="/pricing" className="text-secondary hover:text-primary transition-colors">Pricing</Link>
            <Link to="/faq" className="text-secondary hover:text-primary transition-colors">FAQ</Link>
          </nav>
          <div className="flex items-center gap-md">
            {user ? (
              <Link to="/dashboard" className="text-secondary hover:text-primary font-body-md text-body-md transition-colors">
                Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block text-secondary hover:text-primary font-body-md text-body-md transition-colors">
                  Login
                </Link>
                <Link to="/register" className="bg-primary text-on-primary px-lg py-sm rounded-full font-label-md text-label-md hover:bg-primary-hover transition-colors">
                  Start Free Trial
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-surface-container border-t border-outline-variant">
        <div className="py-xxl px-lg max-w-container-max mx-auto flex flex-col md:flex-row justify-between items-center gap-md">
          <div className="font-headline-sm text-headline-sm font-bold text-on-surface">Maintix</div>
          <div className="flex flex-wrap gap-md justify-center font-body-sm text-body-sm">
            <Link to="/features" className="text-on-surface-variant hover:underline">Features</Link>
            <Link to="/pricing" className="text-on-surface-variant hover:underline">Pricing</Link>
            <Link to="/faq" className="text-on-surface-variant hover:underline">FAQ</Link>
            <a href="mailto:support@maintix.io" className="text-on-surface-variant hover:underline">Contact</a>
          </div>
          <div className="font-body-sm text-body-sm text-on-surface-variant">© 2026 Maintix. All rights reserved.</div>
        </div>
      </footer>
    </div>
  );
}
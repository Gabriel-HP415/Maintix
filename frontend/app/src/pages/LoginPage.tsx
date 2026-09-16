import { FormEvent, useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as any;
  const requestedPath = location.state?.from?.pathname;

const from =
  requestedPath && requestedPath !== "/dashboard"
    ? requestedPath
    : "/";

  const [email, setEmail] = useState("admin@maintix.io");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) return <Navigate to={from} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err?.response?.data?.message || "Invalid credentials");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-gradient-modern min-h-screen flex items-center justify-center p-4 md:p-8 font-body-md text-text-primary">
      <button
        className="absolute top-6 right-6 p-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all duration-200 z-50 focus:outline-none focus:ring-2 focus:ring-primary-container"
        aria-label="Toggle theme"
        onClick={() => document.documentElement.classList.toggle("dark")}
      >
        <span className="material-symbols-outlined">contrast</span>
      </button>

      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-0 rounded-xl overflow-hidden shadow-[0px_20px_50px_rgba(0,0,0,0.1)] glass-panel relative z-10">
        {/* Left: Form */}
        <div className="p-8 md:p-12 lg:p-16 flex flex-col justify-center bg-white/40 relative z-20">
          <div className="w-full max-w-md mx-auto">
            <div className="mb-10 flex items-center gap-3">
              <img
                alt="Maintix Logo"
                className="h-10 w-10 object-contain rounded-md"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCbawoWmMf63N5UDVwsvrKov-rzUUIRFuJg0AFLDCzoEFxDNYZft4L5enwZV0ECu0zK3_CQe5zfpvYHTwWZcKrSFr2kKoBG7OiFW5k2MNHfA6pXF7RNOJh-iHfqPt2vRAiYvBEddODM2k3rDXcS5vS6jcPRLIDOTRwQLpNvlfnyMlgAS0JBO1Q20nP2kZ5thruAHzQf9yKcmHT38iqTcda7wXycstCpzhICIdpY6Ote8xJFWysSS90hUg"
              />
              <div>
                <h1 className="font-headline-md text-headline-md text-text-primary">Maintix</h1>
                <p className="font-caption text-caption text-text-secondary uppercase tracking-wider">Enterprise CMMS</p>
              </div>
            </div>

            <div className="mb-8">
              <h2 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg text-text-primary mb-2">
                Welcome back
              </h2>
              <p className="font-body-lg text-body-lg text-text-secondary">
                Sign in to access your dashboard, manage work orders, and monitor asset health.
              </p>
            </div>

            <form className="space-y-6" onSubmit={onSubmit}>
              <div className="space-y-1">
                <label className="font-label-md text-label-md text-text-primary block" htmlFor="email">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-text-secondary text-[20px]">mail</span>
                  </div>
                  <input
                    className="w-full pl-10 pr-4 py-2.5 bg-white/60 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container focus:border-primary-container transition-all duration-200 outline-none font-body-md text-body-md text-text-primary placeholder-text-secondary/50"
                    id="email"
                    name="email"
                    placeholder="engineer@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    type="email"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="font-label-md text-label-md text-text-primary block" htmlFor="password">Password</label>
                  <a className="font-label-md text-label-md text-primary-container hover:text-primary-hover transition-colors" href="#">Forgot Password?</a>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-text-secondary text-[20px]">lock</span>
                  </div>
                  <input
                    className="w-full pl-10 pr-10 py-2.5 bg-white/60 border border-border-subtle rounded-lg focus:ring-2 focus:ring-primary-container focus:border-primary-container transition-all duration-200 outline-none font-body-md text-body-md text-text-primary placeholder-text-secondary/50"
                    id="password"
                    name="password"
                    placeholder="••••••••"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-secondary hover:text-text-primary transition-colors"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? "visibility" : "visibility_off"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <input
                    className="h-4 w-4 rounded border-border-subtle text-primary-container focus:ring-primary-container bg-white/60"
                    id="remember"
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => setRemember(e.target.checked)}
                  />
                  <label className="ml-2 block font-body-md text-body-md text-text-secondary" htmlFor="remember">
                    Remember me for 30 days
                  </label>
                </div>
              </div>

              {error && (
                <div className="bg-error/10 text-error text-body-md px-3 py-2 rounded-lg">{error}</div>
              )}

              <button
                className="w-full py-3 px-4 bg-primary-container hover:bg-primary-hover text-white font-button text-button rounded-lg shadow-sm hover:shadow-md transition-all duration-200 flex justify-center items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Signing In..." : "Sign In"}
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </form>

            <div className="mt-8 text-center">
              <p className="font-body-md text-body-md text-text-secondary">
                Need an account?{" "}
                <a className="font-label-md text-label-md text-primary-container hover:text-primary-hover transition-colors" href="#">
                  Contact Administrator
                </a>
              </p>
            </div>

            <div className="mt-6 p-3 rounded-lg bg-primary-fixed/20 border border-primary/20 text-caption">
              <p className="font-caption text-caption text-text-secondary">
                <strong>Demo accounts:</strong> admin@maintix.io / Admin@123 · manager@maintix.io / Manager@123 · tech@maintix.io / Tech@123
              </p>
            </div>
          </div>
        </div>

        {/* Right: Illustration */}
        <div className="hidden lg:flex relative overflow-hidden bg-white/20 items-center justify-center p-12">
          <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-primary-fixed/30 rounded-full blur-3xl mix-blend-multiply opacity-70"></div>
          <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 bg-info/20 rounded-full blur-3xl mix-blend-multiply opacity-70"></div>
          <div className="relative z-10 w-full max-w-md animate-float">
            <img
              className="w-full h-auto object-contain drop-shadow-2xl"
              alt="3D illustration of a maintenance engineer examining a holographic schematic"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAGtNVtIRImfn7ny8FbJpKzEeYZZrj_uZx2sTW0pbVRJ0Zqiat-870BADtE7z_Nh5W6jUjpFwbAvVLLZUIT1D2C1owhohX0k0-FEdFbxXnLE9djC_0RdltJ9n3cEAjIbnT4BrjnknHPuZYJtyEAytjHYCsEhzzoMfFhR07XqsO_vY-010F8ByItXQ81319i5XjDhsRshAnOtB16JR59uTtnzLerT1d6rbSirX0-jhDEQYbzUi2jXqN2kw"
            />
          </div>
          <div className="absolute bottom-12 left-12 right-12 glass-panel p-6 rounded-xl border border-white/40 shadow-lg">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary-container/10 rounded-lg">
                <span className="material-symbols-outlined text-primary-container">precision_manufacturing</span>
              </div>
              <div>
                <h3 className="font-headline-sm text-headline-sm text-text-primary mb-1">Precision Maintenance</h3>
                <p className="font-body-md text-body-md text-text-secondary">
                  Streamline your operations with predictive analytics and intelligent work order routing.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
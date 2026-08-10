import { Link } from "react-router-dom";

const plans = [
  {
    name: "Starter",
    badge: null,
    price: "Free",
    period: "for 14 days",
    description: "All features, no credit card required",
    features: [
      "Up to 5 users",
      "Up to 50 equipment items",
      "Work orders & PM scheduling",
      "Basic inventory tracking",
      "Email support"
    ],
    cta: "Start free trial",
    highlight: false
  },
  {
    name: "Team",
    badge: "Most Popular",
    price: "$49",
    period: "per user / month",
    description: "For growing maintenance teams",
    features: [
      "Unlimited users",
      "Unlimited equipment",
      "QR code scanning",
      "Spare parts & purchase orders",
      "Reports & KPI dashboards",
      "Priority email & chat support"
    ],
    cta: "Start free trial",
    highlight: true
  },
  {
    name: "Enterprise",
    badge: null,
    price: "Custom",
    period: "contact sales",
    description: "For multi-site operations",
    features: [
      "Everything in Team",
      "Multi-site inventory",
      "SSO & advanced RBAC",
      "API access & webhooks",
      "SLA & dedicated success manager",
      "On-premise deployment option"
    ],
    cta: "Talk to sales",
    highlight: false
  }
];

export default function PricingPage() {
  return (
    <div className="max-w-container-max mx-auto px-lg py-xxl">
      <header className="text-center mb-xl">
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-surface mb-md">Pricing</h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mx-auto">
          Start free for 14 days. Upgrade when you're ready — no hidden fees.
        </p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`rounded-xl p-lg flex flex-col ${
              plan.highlight
                ? "bg-surface-container-lowest border-2 border-primary shadow-lg relative"
                : "bg-surface-container-lowest border border-outline-variant shadow-sm"
            }`}
          >
            {plan.badge && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-on-primary px-md py-xs rounded-full font-label-md text-label-md">
                {plan.badge}
              </span>
            )}
            <h2 className="font-headline-md text-headline-md text-on-surface mb-sm">{plan.name}</h2>
            <div className="flex items-baseline gap-sm mb-xs">
              <span className="font-headline-lg text-headline-lg text-on-surface">{plan.price}</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">{plan.period}</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mb-md">{plan.description}</p>
            <ul className="space-y-sm mb-lg flex-1">
              {plan.features.map((f) => (
                <li key={f} className="flex items-start gap-sm font-body-sm text-body-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-success" style={{ fontSize: 18 }}>check_circle</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Link
              to="/register"
              className={`block text-center px-lg py-sm rounded-full font-label-md text-label-md transition-colors ${
                plan.highlight
                  ? "bg-primary text-on-primary hover:bg-primary-hover"
                  : "bg-surface-container text-on-surface border border-outline-variant hover:bg-surface-container-high"
              }`}
            >
              {plan.cta}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
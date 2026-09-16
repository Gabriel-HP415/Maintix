import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function UserDashboardPage() {
  const { user } = useAuth();

  return (
    <div>
      <div className="mb-stack-lg">
        <h2 className="font-headline-md text-headline-md text-text-primary">
          Welcome, {user?.fullName}!
        </h2>
        <p className="font-body-md text-body-md text-text-secondary mt-1">
          Manage your requests and view maintenance information.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-stack-md">
        <Link
          to="/work-orders"
          className="bg-white rounded-xl border border-border-subtle p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <span className="material-symbols-outlined text-primary text-3xl">
            assignment
          </span>

          <h3 className="font-headline-sm text-headline-sm mt-3">
            Work Orders
          </h3>

          <p className="text-body-md text-text-secondary mt-2">
            View maintenance work orders and track reported problems.
          </p>
        </Link>

        <Link
          to="/work-orders"
          className="bg-white rounded-xl border border-border-subtle p-6 shadow-sm hover:shadow-md transition-shadow"
        >
          <span className="material-symbols-outlined text-warning text-3xl">
            report_problem
          </span>

          <h3 className="font-headline-sm text-headline-sm mt-3">
            Report Equipment Failure
          </h3>

          <p className="text-body-md text-text-secondary mt-2">
            Report a damaged or malfunctioning piece of equipment.
          </p>
        </Link>
      </div>
    </div>
  );
}

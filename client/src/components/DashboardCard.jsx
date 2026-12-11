import { Link } from "react-router-dom";

export default function DashboardCard({ to, title, description, icon: Icon, badge }) {
  return (
    <Link
      to={to}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md"
    >
      <div>
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition">
            {Icon && <Icon className="h-5 w-5" />}
          </div>
          {badge && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {badge}
            </span>
          )}
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
        <p className="mt-1.5 text-sm text-slate-600">{description}</p>
      </div>
      <span className="mt-4 text-xs font-semibold text-indigo-600 group-hover:underline">
        Open module →
      </span>
    </Link>
  );
}

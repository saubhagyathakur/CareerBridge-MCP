import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Target,
  MessageSquare,
  Mic,
  ClipboardList,
  UserCircle,
  Building2,
  ShieldCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
    isActive
      ? "bg-indigo-600 text-white shadow-sm"
      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
  }`;

export default function Sidebar() {
  const { user } = useAuth();
  const role = user?.role || "student";

  return (
    <aside className="w-full shrink-0 border-b border-slate-200 bg-white p-4 lg:min-h-[calc(100vh-4rem)] lg:w-64 lg:border-b-0 lg:border-r">
      <nav className="flex flex-wrap gap-1.5 lg:flex-col">
        <NavLink to="/dashboard" className={linkClass}>
          <LayoutDashboard className="h-4 w-4" />
          Dashboard
        </NavLink>
        <NavLink to="/jobs" className={linkClass}>
          <Briefcase className="h-4 w-4" />
          Explore Jobs
        </NavLink>
        <NavLink to="/ai" className={linkClass}>
          <MessageSquare className="h-4 w-4" />
          AI Career Coach
        </NavLink>
        <NavLink to="/skill-gap" className={linkClass}>
          <Target className="h-4 w-4" />
          Skill Gap Analyzer
        </NavLink>
        <NavLink to="/interview" className={linkClass}>
          <Mic className="h-4 w-4" />
          Interview Coach
        </NavLink>
        <NavLink to="/resume" className={linkClass}>
          <FileText className="h-4 w-4" />
          Resume Builder
        </NavLink>
        {role === "student" && (
          <NavLink to="/applications" className={linkClass}>
            <ClipboardList className="h-4 w-4" />
            Applications
          </NavLink>
        )}
        <NavLink to="/profile" className={linkClass}>
          <UserCircle className="h-4 w-4" />
          My Profile
        </NavLink>
        {(role === "recruiter" || role === "admin") && (
          <NavLink to="/recruiter" className={linkClass}>
            <Building2 className="h-4 w-4" />
            Recruiter Console
          </NavLink>
        )}
        {role === "admin" && (
          <NavLink to="/admin" className={linkClass}>
            <ShieldCheck className="h-4 w-4" />
            Admin Dashboard
          </NavLink>
        )}
      </nav>
    </aside>
  );
}

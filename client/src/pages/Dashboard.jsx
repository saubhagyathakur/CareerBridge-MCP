import {
  Briefcase,
  UserCircle,
  FileText,
  ClipboardList,
  MessageSquare,
  Target,
  Mic,
  Building2,
  ShieldCheck
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DashboardCard from "../components/DashboardCard";

export default function Dashboard() {
  const { user } = useAuth();
  const role = user?.role || "student";

  return (
    <div>
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-7 text-white shadow-md">
        <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-medium capitalize">
          {role} workspace
        </span>
        <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
          Welcome, {user?.name || "Job Seeker"}
        </h1>
        <p className="mt-1 text-sm text-indigo-100">
          Connect Your Skills. Discover Opportunities. Build Your Future.
        </p>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          to="/jobs"
          title="Explore Jobs"
          description="Search active internships and full-time roles with real-time skill match scores."
          icon={Briefcase}
          badge="Portal"
        />
        <DashboardCard
          to="/ai"
          title="AI Career Coach"
          description="Chat with CareerBridge AI powered by OpenAI and MCP career tools."
          icon={MessageSquare}
          badge="MCP"
        />
        <DashboardCard
          to="/skill-gap"
          title="Skill Gap Analyzer"
          description="Compare your profile skills against any target role to spot missing skills."
          icon={Target}
          badge="Analytics"
        />
        <DashboardCard
          to="/resume"
          title="Resume Builder"
          description="Create, version, and AI-polish tailored resumes for your applications."
          icon={FileText}
          badge="AI Assist"
        />
        <DashboardCard
          to="/interview"
          title="Interview Coach"
          description="Practice role-specific technical & behavioral questions with AI feedback."
          icon={Mic}
          badge="Practice"
        />
        <DashboardCard
          to="/profile"
          title="My Profile"
          description="Manage your education, experience, and technical skills."
          icon={UserCircle}
        />
        {role === "student" && (
          <DashboardCard
            to="/applications"
            title="Applications"
            description="Track application statuses from applied to shortlisted and offered."
            icon={ClipboardList}
          />
        )}
        {(role === "recruiter" || role === "admin") && (
          <DashboardCard
            to="/recruiter"
            title="Recruiter Console"
            description="Publish job postings and review candidate applications."
            icon={Building2}
            badge="Recruiter"
          />
        )}
        {role === "admin" && (
          <DashboardCard
            to="/admin"
            title="Admin Dashboard"
            description="Monitor platform analytics, users, and role permissions."
            icon={ShieldCheck}
            badge="Admin"
          />
        )}
      </div>
    </div>
  );
}

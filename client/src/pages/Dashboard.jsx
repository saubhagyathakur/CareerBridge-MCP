import DashboardCard from "../components/DashboardCard";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  return (
    <main className="dashboard">
      <h1>Welcome, {user?.name || "Job Seeker"}</h1>
      <p className="muted">
        Connect Your Skills. Discover Opportunities. Build Your Future.
      </p>
      <div className="dashboard-grid">
        <DashboardCard
          to="/jobs"
          title="Explore Jobs"
          description="Search active openings and internships matching your skills."
        />
        <DashboardCard
          to="/profile"
          title="My Profile"
          description="Manage your skills, education, and career bio."
        />
        {user?.role === "student" && (
          <>
            <DashboardCard
              to="/resume"
              title="Resume Builder"
              description="Create and version tailored resumes."
            />
            <DashboardCard
              to="/applications"
              title="Applications"
              description="Track your job application statuses."
            />
            <DashboardCard
              to="/ai"
              title="AI Career Coach"
              description="Chat with CareerBridge AI powered by MCP."
            />
            <DashboardCard
              to="/skill-gap"
              title="Skill Gap Analysis"
              description="Compare your skills against target roles."
            />
            <DashboardCard
              to="/interview"
              title="Interview Coach"
              description="Practice interview questions and get AI feedback."
            />
          </>
        )}
        {user?.role === "recruiter" && (
          <DashboardCard
            to="/recruiter"
            title="Recruiter Portal"
            description="Post jobs and review student applications."
          />
        )}
      </div>
    </main>
  );
}

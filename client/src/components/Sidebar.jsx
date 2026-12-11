import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <aside className="sidebar">
      <nav>
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/jobs">Explore Jobs</NavLink>
        <NavLink to="/profile">My Profile</NavLink>
        {user.role === "student" && (
          <>
            <NavLink to="/resume">Resume Builder</NavLink>
            <NavLink to="/applications">Applications</NavLink>
            <NavLink to="/skill-gap">Skill Gap Analyzer</NavLink>
            <NavLink to="/interview">Interview Coach</NavLink>
            <NavLink to="/ai">AI Career Coach</NavLink>
          </>
        )}
        {user.role === "recruiter" && (
          <NavLink to="/recruiter">Recruiter Portal</NavLink>
        )}
      </nav>
    </aside>
  );
}

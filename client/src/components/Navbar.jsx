import { Link, useNavigate } from "react-router-dom";
import { Briefcase, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <Link to="/dashboard" className="navbar-brand">
        <Briefcase size={22} />
        <span>CareerBridge MCP</span>
      </Link>
      {user && (
        <div className="navbar-user">
          <span className="badge">{user.role}</span>
          <span>{user.name}</span>
          <button type="button" className="btn-secondary" onClick={handleLogout}>
            <LogOut size={16} />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}

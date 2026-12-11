import { Link } from "react-router-dom";

export default function DashboardCard({ to, title, description }) {
  return (
    <Link to={to} className="dashboard-card">
      <h2>{title}</h2>
      <p>{description}</p>
    </Link>
  );
}

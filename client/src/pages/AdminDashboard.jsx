import { useEffect, useState } from "react";
import { Users, Briefcase, FileText, ClipboardList } from "lucide-react";
import api from "../services/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);

  async function loadData() {
    const [statsRes, usersRes] = await Promise.all([
      api.get("/admin/stats"),
      api.get("/admin/users")
    ]);
    setStats(statsRes.data);
    setUsers(usersRes.data);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleRoleChange(userId, role) {
    await api.patch(`/admin/users/${userId}/role`, { role });
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="text-sm text-slate-600">Platform analytics, user management, and role governance.</p>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Users", value: stats.counts.users, icon: Users },
            { label: "Job Postings", value: stats.counts.jobs, icon: Briefcase },
            { label: "Applications", value: stats.counts.applications, icon: ClipboardList },
            { label: "Saved Resumes", value: stats.counts.resumes, icon: FileText }
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-medium">{label}</span>
                <Icon className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-900">{value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Registered Users</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-3 pr-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                    >
                      <option value="student">student</option>
                      <option value="recruiter">recruiter</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { adminAPI } from '../services/api';
import { Shield, Users, FileSearch, Briefcase } from 'lucide-react';

export default function AdminPanel() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);

  useEffect(() => {
    adminAPI.stats().then(({ data }) => setStats(data)).catch(() => {});
    adminAPI.users().then(({ data }) => setUsers(data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold flex items-center gap-2">
          <Shield className="text-brand-gold" /> Admin Panel
        </h1>
        <p className="mt-1 text-brand-muted">Recruit Roots platform overview</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: 'Users', value: stats?.users, icon: Users },
          { label: 'Resumes analyzed', value: stats?.resumes, icon: FileSearch },
          { label: 'Applications', value: stats?.applications, icon: Briefcase },
          { label: 'Avg ATS score', value: stats?.avgAtsScore, icon: FileSearch },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card-glass p-6">
            <Icon className="text-brand-gold mb-2" size={22} />
            <p className="text-sm text-brand-muted">{label}</p>
            <p className="font-display text-2xl font-bold">{value ?? '—'}</p>
          </div>
        ))}
      </div>

      <div className="card-glass overflow-hidden">
        <h2 className="p-4 font-semibold border-b border-brand-border">Registered users</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-brand-muted border-b border-brand-border">
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Profile score</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id} className="border-b border-brand-border/50 hover:bg-white/5">
                  <td className="p-4">{u.name}</td>
                  <td className="p-4 text-brand-muted">{u.email}</td>
                  <td className="p-4">
                    <span className={`rounded-sm px-2 py-0.5 text-xs ${u.role === 'admin' ? 'bg-brand-gold/20 text-brand-gold' : 'bg-white/10'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4">{u.profileScore ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-brand-muted">
        To enable admin: open <code className="text-brand-gold">backend/data/db.json</code> and set{' '}
        <code className="text-brand-gold">&quot;role&quot;: &quot;admin&quot;</code> for your user.
      </p>
    </div>
  );
}

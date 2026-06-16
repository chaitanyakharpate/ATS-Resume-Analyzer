import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { FileSearch, Briefcase, MessageSquare, TrendingUp, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { applicationAPI, resumeAPI } from '../services/api';
import ScoreRing from '../components/ScoreRing';

const COLORS = ['#FFC627', '#3b82f6', '#ef4444', '#22c55e'];

export default function Dashboard() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [latestResume, setLatestResume] = useState(null);

  useEffect(() => {
    applicationAPI.analytics().then(({ data }) => setAnalytics(data)).catch(() => {});
    resumeAPI.list().then(({ data }) => setLatestResume(data[0])).catch(() => {});
  }, []);

  const pieData = analytics
    ? Object.entries(analytics.byStatus).map(([name, value]) => ({ name, value }))
    : [];

  const barData = analytics
    ? Object.entries(analytics.monthly || {}).map(([month, count]) => ({ month, count }))
    : [];

  const quickLinks = [
    { to: '/app/resume', icon: FileSearch, label: 'Resume Analyzer', desc: 'Upload PDF & get ATS score' },
    { to: '/app/jobs', icon: Briefcase, label: 'Job Tracker', desc: 'Manage applications' },
    { to: '/app/chat', icon: MessageSquare, label: 'AI Chatbot', desc: 'Career guidance' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">
          Welcome, {user?.name?.split(' ')[0]}
        </h1>
        <p className="mt-1 text-brand-muted">Your career command center</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Applications', value: analytics?.total ?? 0, icon: Briefcase },
          { label: 'Success rate', value: `${analytics?.successRate ?? 0}%`, icon: TrendingUp },
          { label: 'ATS Score', value: latestResume?.atsScore ?? '—', icon: FileSearch },
          { label: 'Profile score', value: user?.profileScore ?? 0, icon: TrendingUp },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="card-glass p-6">
            <Icon className="text-brand-gold mb-3" size={24} />
            <p className="text-sm text-brand-muted">{label}</p>
            <p className="font-display text-3xl font-bold mt-1">{value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-glass p-6 flex flex-col items-center justify-center lg:col-span-1">
          <ScoreRing score={latestResume?.atsScore ?? 0} label="Latest ATS Score" />
          {!latestResume && (
            <Link to="/app/resume" className="mt-4 text-sm text-brand-gold hover:underline">
              Upload your first resume →
            </Link>
          )}
        </div>
        <div className="card-glass p-6 lg:col-span-2">
          <h2 className="font-display text-lg font-semibold mb-4">Applications by status</h2>
          {pieData.some((d) => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#141416', border: '1px solid #2a2a2e' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-brand-muted text-sm py-12 text-center">Add applications to see analytics</p>
          )}
        </div>
      </div>

      {barData.length > 0 && (
        <div className="card-glass p-6">
          <h2 className="font-display text-lg font-semibold mb-4">Applications over time</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={barData}>
              <XAxis dataKey="month" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip contentStyle={{ background: '#141416', border: '1px solid #2a2a2e' }} />
              <Bar dataKey="count" fill="#FFC627" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {quickLinks.map(({ to, icon: Icon, label, desc }) => (
          <Link
            key={to}
            to={to}
            className="card-glass group flex items-center justify-between p-6 transition hover:border-brand-gold/40"
          >
            <div>
              <Icon className="text-brand-gold mb-2" size={24} />
              <h3 className="font-semibold">{label}</h3>
              <p className="text-sm text-brand-muted">{desc}</p>
            </div>
            <ArrowRight className="text-brand-muted group-hover:text-brand-gold group-hover:translate-x-1 transition" />
          </Link>
        ))}
      </div>
    </div>
  );
}

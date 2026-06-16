import { useEffect, useState } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO, addMonths, subMonths } from 'date-fns';
import { Plus, Trash2, Bell, Calendar as CalIcon } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { applicationAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['Applied', 'Interview', 'Rejected', 'Offer'];
const STATUS_COLORS = {
  Applied: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  Interview: 'bg-brand-gold/20 text-brand-gold border-brand-gold/30',
  Rejected: 'bg-red-500/20 text-red-300 border-red-500/30',
  Offer: 'bg-green-500/20 text-green-300 border-green-500/30',
};

const emptyForm = {
  companyName: '',
  role: '',
  status: 'Applied',
  notes: '',
  dateApplied: format(new Date(), 'yyyy-MM-dd'),
  deadline: '',
  interviewDate: '',
  location: '',
};

export default function JobTracker() {
  const { refreshUser } = useAuth();
  const [apps, setApps] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState('list');
  const [calMonth, setCalMonth] = useState(new Date());

  const load = () => {
    applicationAPI.list().then(({ data }) => setApps(data));
    applicationAPI.analytics().then(({ data }) => setAnalytics(data));
    applicationAPI.calendar().then(({ data }) => setEvents(data));
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      deadline: form.deadline || undefined,
      interviewDate: form.interviewDate || undefined,
    };
    await applicationAPI.create(payload);
    setForm(emptyForm);
    setShowForm(false);
    load();
    refreshUser();
  };

  const updateStatus = async (id, status) => {
    await applicationAPI.update(id, { status });
    load();
    refreshUser();
  };

  const deleteApp = async (id) => {
    if (!confirm('Delete this application?')) return;
    await applicationAPI.delete(id);
    load();
  };

  const sendReminder = async (id) => {
    const { data } = await applicationAPI.remind(id);
    alert(data.message);
  };

  const runReminders = async () => {
    const { data } = await applicationAPI.runReminders();
    alert(`Processed ${data.processed} reminder(s)`);
    load();
  };

  const monthStart = startOfMonth(calMonth);
  const monthEnd = endOfMonth(calMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const chartData = analytics
    ? Object.entries(analytics.byStatus).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Job Application Tracker</h1>
          <p className="mt-1 text-brand-muted">Track status, deadlines, and interview calendar</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={runReminders} className="btn-outline text-sm py-2">
            <Bell size={16} /> Run email reminders
          </button>
          <button type="button" onClick={() => setShowForm(!showForm)} className="btn-gold text-sm py-2">
            <Plus size={16} /> Add application
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        {['list', 'calendar', 'analytics'].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`px-4 py-2 text-sm font-medium rounded-sm capitalize transition ${
              view === v ? 'bg-brand-gold text-brand-dark' : 'bg-brand-card border border-brand-border text-brand-muted hover:text-white'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card-glass p-6 grid gap-4 md:grid-cols-2 animate-slide-up">
          <input className="input-field" placeholder="Company name *" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} required />
          <input className="input-field" placeholder="Role *" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required />
          <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <input type="date" className="input-field" value={form.dateApplied} onChange={(e) => setForm({ ...form, dateApplied: e.target.value })} />
          <input type="date" className="input-field" placeholder="Deadline" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          <input type="datetime-local" className="input-field" value={form.interviewDate} onChange={(e) => setForm({ ...form, interviewDate: e.target.value })} />
          <textarea className="input-field md:col-span-2" placeholder="Notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="btn-gold">Save application</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {view === 'list' && (
        <div className="space-y-3">
          {apps.length === 0 ? (
            <div className="card-glass p-12 text-center text-brand-muted">No applications yet. Add your first one above.</div>
          ) : (
            apps.map((app) => (
              <div key={app._id} className="card-glass p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-semibold">{app.companyName}</h3>
                  <p className="text-sm text-brand-muted">{app.role}</p>
                  {app.notes && <p className="text-xs text-brand-muted mt-1 max-w-md">{app.notes}</p>}
                  <p className="text-xs text-brand-muted mt-1">Applied: {format(new Date(app.dateApplied), 'MMM d, yyyy')}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app._id, e.target.value)}
                    className={`input-field w-auto text-sm py-1 ${STATUS_COLORS[app.status]}`}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  {app.interviewDate && (
                    <button type="button" onClick={() => sendReminder(app._id)} className="btn-outline text-xs py-1 px-2">
                      <Bell size={14} /> Remind
                    </button>
                  )}
                  <button type="button" onClick={() => deleteApp(app._id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded-sm">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {view === 'calendar' && (
        <div className="card-glass p-6">
          <div className="flex items-center justify-between mb-6">
            <button type="button" className="btn-outline text-sm py-1" onClick={() => setCalMonth((m) => subMonths(m, 1))}>
              Prev
            </button>
            <h2 className="font-display font-semibold flex items-center gap-2">
              <CalIcon size={20} className="text-brand-gold" />
              {format(calMonth, 'MMMM yyyy')}
            </h2>
            <button type="button" className="btn-outline text-sm py-1" onClick={() => setCalMonth((m) => addMonths(m, 1))}>
              Next
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-brand-muted mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: monthStart.getDay() }).map((_, i) => (
              <div key={`e-${i}`} />
            ))}
            {days.map((day) => {
              const dayEvents = events.filter((ev) => ev.date && isSameDay(parseISO(ev.date), day));
              return (
                <div
                  key={day.toISOString()}
                  className={`min-h-[72px] rounded-sm border p-1 text-xs ${
                    dayEvents.length ? 'border-brand-gold/50 bg-brand-gold/5' : 'border-brand-border'
                  }`}
                >
                  <span className="font-medium">{format(day, 'd')}</span>
                  {dayEvents.map((ev) => (
                    <p key={ev.id} className="mt-1 truncate text-brand-gold" title={ev.title}>
                      {ev.companyName}
                    </p>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === 'analytics' && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card-glass p-6">
            <p className="text-sm text-brand-muted">Total applications</p>
            <p className="font-display text-4xl font-bold text-brand-gold">{analytics?.total ?? 0}</p>
            <p className="mt-2 text-sm">Success rate: {analytics?.successRate ?? 0}%</p>
          </div>
          <div className="card-glass p-6">
            <h3 className="font-semibold mb-4">By status</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip contentStyle={{ background: '#141416', border: '1px solid #2a2a2e' }} />
                <Bar dataKey="value" fill="#FFC627" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  createApplication,
  findApplicationsByUser,
  updateApplication,
  deleteApplication,
  updateUser,
} from '../store/database.js';
import { sendInterviewReminder } from '../services/emailService.js';
import { computeProfileScore } from '../services/profileScore.js';

const router = express.Router();
router.use(protect);

router.get('/', (req, res) => {
  res.json(findApplicationsByUser(req.user.id));
});

router.get('/analytics', (req, res) => {
  const apps = findApplicationsByUser(req.user.id);
  const total = apps.length;
  const byStatus = { Applied: 0, Interview: 0, Rejected: 0, Offer: 0 };
  apps.forEach((a) => {
    if (byStatus[a.status] !== undefined) byStatus[a.status]++;
  });
  const successRate = total ? Math.round(((byStatus.Offer + byStatus.Interview) / total) * 100) : 0;
  const monthly = {};
  apps.forEach((a) => {
    const key = new Date(a.dateApplied).toISOString().slice(0, 7);
    monthly[key] = (monthly[key] || 0) + 1;
  });
  res.json({ total, byStatus, successRate, monthly });
});

router.get('/calendar', (req, res) => {
  const apps = findApplicationsByUser(req.user.id).filter((a) => a.interviewDate);
  const events = apps.map((a) => ({
    id: a.id,
    title: `${a.companyName} — ${a.role}`,
    date: a.interviewDate,
    status: a.status,
    companyName: a.companyName,
    role: a.role,
  }));
  res.json(events);
});

router.post('/', (req, res) => {
  const app = createApplication({ ...req.body, userId: req.user.id });
  const profileScore = computeProfileScore(req.user.id);
  updateUser(req.user.id, { profileScore });
  res.status(201).json(app);
});

router.put('/:id', (req, res) => {
  const app = updateApplication(req.params.id, req.user.id, req.body);
  if (!app) return res.status(404).json({ message: 'Not found' });
  res.json(app);
});

router.delete('/:id', (req, res) => {
  const app = deleteApplication(req.params.id, req.user.id);
  if (!app) return res.status(404).json({ message: 'Not found' });
  res.json({ message: 'Deleted' });
});

router.post('/:id/remind', async (req, res) => {
  const apps = findApplicationsByUser(req.user.id);
  const app = apps.find((a) => a.id === req.params.id);
  if (!app) return res.status(404).json({ message: 'Not found' });
  const result = await sendInterviewReminder(req.user, app);
  if (result.sent) updateApplication(app.id, req.user.id, { reminderSent: true });
  res.json({
    message: result.sent ? 'Reminder sent' : 'Reminder logged (configure SMTP in .env)',
    ...result,
  });
});

router.post('/reminders/run', async (req, res) => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const start = new Date(tomorrow);
  start.setHours(0, 0, 0, 0);
  const end = new Date(tomorrow);
  end.setHours(23, 59, 59, 999);

  const apps = findApplicationsByUser(req.user.id).filter((a) => {
    if (!a.interviewDate || a.reminderSent) return false;
    const d = new Date(a.interviewDate);
    return d >= start && d <= end;
  });

  const results = [];
  for (const app of apps) {
    const r = await sendInterviewReminder(req.user, app);
    if (r.sent || r.simulated) {
      updateApplication(app.id, req.user.id, { reminderSent: true });
    }
    results.push({ id: app.id, ...r });
  }
  res.json({ processed: results.length, results });
});

export default router;

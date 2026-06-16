import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import { getAllUsers, countUsers, countResumes, countApplications, avgAtsScore } from '../store/database.js';

const router = express.Router();
router.use(protect, adminOnly);

router.get('/stats', (_req, res) => {
  res.json({
    users: countUsers(),
    resumes: countResumes(),
    applications: countApplications(),
    avgAtsScore: avgAtsScore(),
  });
});

router.get('/users', (_req, res) => {
  res.json(getAllUsers());
});

export default router;

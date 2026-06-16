import express from 'express';
import jwt from 'jsonwebtoken';
import {
  createUser,
  findUserByEmail,
  getUserWithPassword,
  comparePassword,
  updateUser,
} from '../store/database.js';
import { protect } from '../middleware/auth.js';
import { computeProfileScore } from '../services/profileScore.js';

const router = express.Router();

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || 'dev_secret', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'All fields required' });
    }
    if (findUserByEmail(email)) {
      return res.status(400).json({ message: 'Email already registered' });
    }
    const user = await createUser({ name, email, password });
    res.status(201).json({
      token: signToken(user.id),
      user: { id: user.id, name: user.name, email: user.email, role: user.role, profileScore: 0 },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const found = findUserByEmail(email);
    if (!found) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const userRecord = getUserWithPassword(found.id);
    if (!userRecord || !(await comparePassword(userRecord, password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const profileScore = computeProfileScore(found.id);
    updateUser(found.id, { profileScore });
    res.json({
      token: signToken(found.id),
      user: {
        id: found.id,
        name: found.name,
        email: found.email,
        role: found.role,
        profileScore,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/me', protect, (req, res) => {
  const profileScore = computeProfileScore(req.user.id);
  res.json({
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      profileScore,
    },
  });
});

export default router;

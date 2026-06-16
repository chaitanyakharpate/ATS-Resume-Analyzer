import express from 'express';
import { protect } from '../middleware/auth.js';
import { createChatMessage, findChatByUser, deleteChatByUser } from '../store/database.js';
import { getChatReply } from '../services/chatbot.js';

const router = express.Router();
router.use(protect);

router.get('/history', (req, res) => {
  res.json(findChatByUser(req.user.id));
});

router.post('/', async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) return res.status(400).json({ message: 'Message required' });

  createChatMessage({ userId: req.user.id, role: 'user', content: message });

  const history = findChatByUser(req.user.id, 10);
  const formatted = history.map((m) => ({ role: m.role, content: m.content }));

  const { content, source } = await getChatReply(message, formatted);

  createChatMessage({ userId: req.user.id, role: 'assistant', content });

  res.json({ reply: content, source });
});

router.delete('/history', (req, res) => {
  deleteChatByUser(req.user.id);
  res.json({ message: 'Chat cleared' });
});

export default router;

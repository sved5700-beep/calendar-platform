import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import User from '../models/User.js';

const router = express.Router();

// Зберегти місто користувача
router.post('/city', authenticate, async (req, res) => {
  const { city } = req.body;

  try {
    await User.findByIdAndUpdate(req.userId, { city });
    res.json({ message: 'Місто оновлено' });
  } catch (err) {
    res.status(500).json({ message: 'Помилка оновлення міста' });
  }
});

export default router;

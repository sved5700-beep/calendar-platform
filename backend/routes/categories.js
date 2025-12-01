import express from 'express';
import Category from '../models/Category.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Отримати всі категорії користувача
router.get('/', authenticate, async (req, res) => {
  try {
    const categories = await Category.find({ userId: req.userId });
    res.json(categories);
  } catch (err) {
    res.status(500).json({ message: 'Помилка при отриманні категорій', error: err.message });
  }
});

// Додати нову категорію
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, color } = req.body;
    const category = new Category({ name, color, userId: req.userId });
    await category.save();
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ message: 'Помилка при створенні категорії', error: err.message });
  }
});

// Видалити категорію
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const result = await Category.findOneAndDelete({
      _id: req.params.id,
      userId: req.userId,
    });
    if (!result) return res.status(404).json({ message: 'Категорію не знайдено' });
    res.json({ message: 'Категорію видалено' });
  } catch (err) {
    res.status(500).json({ message: 'Помилка при видаленні категорії', error: err.message });
  }
});


router.put('/:id', authenticate, async (req, res) => {
  const { id } = req.params;
  const { name, color } = req.body;

  try {
    const updated = await Category.findOneAndUpdate(
      { _id: id, userId: req.userId },
      { name, color },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Категорію не знайдено' });
    }

    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Помилка при оновленні категорії', error: err.message });
  }
});

export default router;

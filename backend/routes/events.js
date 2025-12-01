import express from 'express';
import Event from '../models/Event.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

// Додати подію
router.post('/add', authenticate, async (req, res) => {
  try {
    const { title, description, date, time, category, repeat } = req.body;

    const newEvent = new Event({
      userId: req.userId,
      title,
      description,
      date,
      time,
      category,
      repeat: repeat || 'none'
    });

    await newEvent.save();
    res.status(201).json({ message: 'Подія збережена', event: newEvent });
  } catch (err) {
    res.status(500).json({ message: 'Помилка при збереженні', error: err.message });
  }
});


router.get('/:yearMonth', authenticate, async (req, res) => {
  const { yearMonth } = req.params;

  try {
    const startOfMonth = new Date(`${yearMonth}-01`);
    const endOfMonth = new Date(startOfMonth);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);
    endOfMonth.setDate(0); // останній день

    const events = await Event.find({
      userId: req.userId,
      $or: [
        {
          date: {
            $gte: startOfMonth.toISOString().split('T')[0],
            $lte: endOfMonth.toISOString().split('T')[0]
          }
        },
        {
          repeat: { $ne: 'none' }
        }
      ]
    });

    res.json(events);
  } catch (err) {
    res.status(500).json({ message: 'Помилка при отриманні', error: err.message });
  }
});


router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await Event.findOneAndUpdate(
      { _id: id, userId: req.userId }, // тільки власник
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Подію не знайдено' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Помилка при оновленні події', error: err.message });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Event.findOneAndDelete({ _id: id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: 'Подію не знайдено' });
    res.json({ message: 'Подію видалено', id });
  } catch (err) {
    res.status(500).json({ message: 'Помилка при видаленні', error: err.message });
  }
});

router.post('/exclude-date', authenticate, async (req, res) => {
  try {
    const { eventId, excludeDate } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Подія не знайдена' });
    }

    if (!event.excludeDates) {
      event.excludeDates = [];
    }

    if (!event.excludeDates.includes(excludeDate)) {
      event.excludeDates.push(excludeDate);
      await event.save();
    }

    res.status(200).json({ message: 'Дату виключено' });
  } catch (err) {
    res.status(500).json({ message: 'Помилка при виключенні дати', error: err.message });
  }
});


export default router;

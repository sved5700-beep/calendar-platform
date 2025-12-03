import express from 'express';
import Event from '../models/Event.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { generateEventDescription } from '../services/aiService.js';

const router = express.Router();

function parseTimeRange(time) {
  if (!time) {
    return { startTime: null, endTime: null };
  }
  const trimmed = time.trim();
  if (!trimmed) {
    return { startTime: null, endTime: null };
  }
  if (trimmed.includes('-')) {
    const [startRaw, endRaw] = trimmed.split('-').map((s) => s.trim());
    return {
      startTime: startRaw || null,
      endTime: endRaw || null
    };
  }
  const [hStr, mStr] = trimmed.split(':');
  const h = Number.parseInt(hStr || '0', 10);
  const m = Number.parseInt(mStr || '0', 10);
  const endH = (h + 1) % 24;
  const pad = (n) => String(n).padStart(2, '0');
  const startTime = `${pad(h)}:${pad(m)}`;
  const endTime = `${pad(endH)}:${pad(m)}`;
  return { startTime, endTime };
}

router.post('/add', authenticate, async (req, res) => {
  try {
    const { title, description, date, time, category, repeat } = req.body;

    if (!title || !date || !time) {
      return res
        .status(400)
        .json({ message: 'Обовʼязкові поля: title, date, time' });
    }

    const { startTime, endTime } = parseTimeRange(time);

    if (!startTime || !endTime) {
      return res
        .status(400)
        .json({ message: 'Невірний формат часу' });
    }

    const conflict = await Event.findOne({
      userId: req.userId,
      date,
      $or: [
        {
          startTime: { $lt: endTime, $gte: startTime }
        },
        {
          endTime: { $gt: startTime, $lte: endTime }
        },
        {
          startTime: { $lte: startTime },
          endTime: { $gte: endTime }
        }
      ]
    });

    if (conflict) {
      return res
        .status(400)
        .json({ message: 'Конфлікт подій — цей час уже зайнятий.' });
    }

    let finalDescription = description;
    if (!finalDescription || finalDescription.trim() === '') {
      finalDescription = await generateEventDescription(title);
    }

    const newEvent = new Event({
      userId: req.userId,
      title,
      description: finalDescription,
      date,
      time,
      startTime,
      endTime,
      category,
      repeat: repeat || 'none'
    });

    await newEvent.save();
    res.status(201).json({ message: 'Подія збережена', event: newEvent });
  } catch (err) {
    res
      .status(500)
      .json({ message: 'Помилка при збереженні', error: err.message });
  }
});

router.get('/:yearMonth', authenticate, async (req, res) => {
  const { yearMonth } = req.params;

  try {
    const startOfMonth = new Date(`${yearMonth}-01`);
    const endOfMonth = new Date(startOfMonth);
    endOfMonth.setMonth(endOfMonth.getMonth() + 1);
    endOfMonth.setDate(0);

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
    res
      .status(500)
      .json({ message: 'Помилка при отриманні', error: err.message });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const updated = await Event.findOneAndUpdate(
      { _id: id, userId: req.userId },
      req.body,
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: 'Подію не знайдено' });
    res.json(updated);
  } catch (err) {
    res
      .status(500)
      .json({ message: 'Помилка при оновленні події', error: err.message });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Event.findOneAndDelete({
      _id: id,
      userId: req.userId
    });
    if (!deleted)
      return res.status(404).json({ message: 'Подію не знайдено' });
    res.json({ message: 'Подію видалено', id });
  } catch (err) {
    res
      .status(500)
      .json({ message: 'Помилка при видаленні', error: err.message });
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
    res
      .status(500)
      .json({ message: 'Помилка при виключенні дати', error: err.message });
  }
});

export default router;

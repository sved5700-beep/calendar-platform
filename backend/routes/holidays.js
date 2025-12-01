import express from 'express';
import axios from 'axios';
import Holiday from '../models/Holiday.js';

const router = express.Router();

router.get('/:year', async (req, res) => {
  const { year } = req.params;

  try {
    const regex = new RegExp(`^${year}`);
    let holidays = await Holiday.find({ date: { $regex: regex } });

    if (!holidays.length) {
      console.log(`📡 Немає свят ${year} в базі, завантажую з API...`);
      const apiResponse = await axios.get(`https://date.nager.at/api/v3/PublicHolidays/${year}/UA`);
      const externalHolidays = apiResponse.data;

      // Зберігаємо їх у БД
      await Holiday.insertMany(externalHolidays);

      holidays = await Holiday.find({ date: { $regex: regex } });
      console.log(`✅ Свята за ${year} додано до бази`);
    } else {
      console.log(`✅ Свята ${year} знайдено в базі (${holidays.length} шт)`);
    }

    res.json(holidays);
  } catch (err) {
    console.error('❌ Error fetching holidays:', err);
    res.status(500).json({ message: 'Не вдалося отримати свята', error: err.message });
  }
});

export default router;

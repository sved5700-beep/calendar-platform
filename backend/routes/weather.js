import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import User from '../models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId);
    console.log('🌍 user.city =', user.city);

    const city = user.city || 'Kyiv';
    const apiKey = process.env.WEATHER_API_KEY;
    console.log('🔐 API KEY =', apiKey);

    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${city}&units=metric&appid=${apiKey}&lang=ua`;
    console.log('🌐 FETCHING URL:', url);

    const response = await fetch(url);
    console.log('📦 status:', response.status);
    const data = await response.json();
    
    console.log('📤 raw weather:', data);

    if (!data.list) {
      return res.status(500).json({ message: 'Проблема з API погодою' });
    }

    const daily = {};
    data.list.forEach(entry => {
      const date = entry.dt_txt.split(' ')[0];
      if (!daily[date]) {
        daily[date] = {
          temp: entry.main.temp,
          desc: entry.weather[0].description,
          icon: entry.weather[0].icon
        };
      }
    });

    return res.json(Object.entries(daily).slice(0, 7).map(([date, d]) => ({ date, ...d })));
  } catch (err) {
    console.error('🔥 WEATHER API ERROR:', err);
    return res.status(500).json({ message: 'Помилка отримання погоди' });
  }
});


export default router;

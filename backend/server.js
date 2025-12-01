import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import holidaysRoutes from './routes/holidays.js';
import eventsRoutes from './routes/events.js';
import categoryRoutes from './routes/categories.js';
import userRoutes from './routes/user.js';
import weatherRoutes from './routes/weather.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/categories', categoryRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/holidays', holidaysRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/user', userRoutes);
app.use('/api/weather', weatherRoutes);


mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log('✅ Підключено до MongoDB');

  app.listen(process.env.PORT || 5000, () => {
    console.log(`🚀 Сервер запущено на порту ${process.env.PORT || 5000}`);
  });
})
.catch((err) => {
  console.error('❌ Не вдалося підключитися до MongoDB:', err.message);
});

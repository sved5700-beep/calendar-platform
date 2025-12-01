import mongoose from 'mongoose';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import Event from './models/Event.js';
import User from './models/User.js';

dotenv.config();
mongoose.connect(process.env.MONGO_URI);

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.NOTIFY_EMAIL,
    pass: process.env.NOTIFY_PASS
  }
});

const sendReminders = async () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const targetDate = tomorrow.toISOString().split('T')[0];

  const events = await Event.find({ date: targetDate }).populate('userId');

  const all = events.map((event) => {
    const user = event.userId;
    if (!user?.email) return null;
  
    const mailOptions = {
      from: `"Calendar Reminder" <${process.env.NOTIFY_EMAIL}>`,
      to: user.email,
      subject: `⏰ Нагадування: ${event.title}`,
      text: `Привіт, ${user.username}!\n\nНагадуємо, що завтра (${event.date}) заплановано: ${event.title}.\n\nОпис: ${event.description || '—'}\nЧас: ${event.time || 'Не вказано'}`
    };
  
    return transporter.sendMail(mailOptions)
      .then(() => console.log(`📧 Надіслано: ${event.title} → ${user.email}`))
      .catch((err) => console.error(`❌ Помилка надсилання: ${event.title}`, err));
  });
  
  await Promise.all(all);
  mongoose.disconnect();
  
};

sendReminders();

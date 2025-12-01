import mongoose from 'mongoose';
import dotenv from 'dotenv';
import axios from 'axios';
import Holiday from './models/Holiday.js'; 

dotenv.config();

const seedHolidays = async (year) => {
  try {

    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('Підключено до MongoDB');


    await Holiday.deleteMany({});
    console.log('Колекція свят очищена');


    const apiUrl = `https://date.nager.at/api/v3/PublicHolidays/${year}/UA`;
    const response = await axios.get(apiUrl);
    const holidaysData = response.data;
    console.log(`Завантажено ${holidaysData.length} свят з API`);


    await Holiday.insertMany(holidaysData);
    console.log('Свята успішно додані до бази даних');

    process.exit();
  } catch (error) {
    console.error('Помилка при посіві свят:', error);
    process.exit(1);
  }
};

seedHolidays(2025);

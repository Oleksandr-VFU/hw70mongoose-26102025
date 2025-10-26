import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { initializeDatabase } from '../data/seedDatabase.mjs';

// Завантажуємо environment змінні
dotenv.config();

// MongoDB Atlas підключення з environment змінних
const uri = process.env.MONGODB_URI;
const dbName = process.env.DB_NAME || 'blog';

if (!uri) {
  console.error('❌ ПОМИЛКА: MONGODB_URI не встановлено в environment змінних!');
  console.error('📝 Створіть .env файл з прикладу .env.example та вкажіть ваш MongoDB Atlas URI');
  process.exit(1);
}

async function connectToMongoDB() {
  try {
    await mongoose.connect(uri, {
      dbName: dbName
    });
    
    console.log('✅ Успішно підключено до MongoDB Atlas через Mongoose');
    console.log(`📄 Використовується база даних: ${dbName}`);
    
    // Тестування підключення
    await mongoose.connection.db.admin().ping();
    console.log('🏓 MongoDB Atlas відповідає на ping');
    
    // Ініціалізація колекцій з реалістичними даними
    await initializeDatabase(mongoose.connection.db);
    
    return mongoose.connection.db;
  } catch (error) {
    console.error('❌ Помилка підключення до MongoDB:', error);
    throw error;
  }
}

// Функція для закриття з'єднання
async function closeMongoDB() {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      console.log('✅ MongoDB з\'єднання закрито');
    }
  } catch (error) {
    console.error('❌ Помилка при закритті MongoDB:', error);
    // Не кидаємо помилку, щоб не заблокувати процес завершення
  }
}

// Експорт для використання в інших модулях
export { connectToMongoDB, closeMongoDB };
export const db = mongoose.connection.db;
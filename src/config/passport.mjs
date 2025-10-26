import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcryptjs';
import { UserModel } from '../models/index.mjs';

// Конфігурація LocalStrategy для авторизації через email та пароль з MongoDB
passport.use(new LocalStrategy({
  usernameField: 'email', // Використовуємо email замість username
  passwordField: 'password'
}, async (email, password, done) => {
  try {
    // Знаходимо користувача за email в MongoDB
    const user = await UserModel.findOne({ email });
    
    if (!user) {
      return done(null, false, { message: 'Неправильний email або пароль' });
    }
    
    // Перевіряємо пароль
    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return done(null, false, { message: 'Неправильний email або пароль' });
    }
    
    // Повертаємо користувача без пароля з перевіркою наявності полів
    const userWithoutPassword = {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      isActive: user.isActive !== undefined ? user.isActive : true,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };
    
    return done(null, userWithoutPassword);
    
  } catch (error) {
    console.error('Помилка авторизації через Passport:', error);
    return done(error);
  }
}));

// Серіалізація користувача для збереження в сесії
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Десеріалізація користувача з сесії з MongoDB
passport.deserializeUser(async (id, done) => {
  try {
    const user = await UserModel.findOne({ _id: parseInt(id) });
    
    if (user) {
      const userWithoutPassword = {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        isActive: user.isActive !== undefined ? user.isActive : true,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt
      };
      done(null, userWithoutPassword);
    } else {
      done(new Error('Користувача не знайдено в базі даних'), null);
    }
  } catch (error) {
    console.error('Помилка десеріалізації користувача:', error);
    done(error, null);
  }
});

// Функції для роботи з користувачами через MongoDB
export const findUserByEmail = async (email) => {
  try {
    return await UserModel.findOne({ email });
  } catch (error) {
    console.error('Помилка пошуку користувача за email:', error);
    return null;
  }
};

export const findUserById = async (id) => {
  try {
    return await UserModel.findOne({ _id: parseInt(id) });
  } catch (error) {
    console.error('Помилка пошуку користувача за ID:', error);
    return null;
  }
};

// Функція для створення нового користувача в MongoDB
export const createUser = async (userData) => {
  try {
    const { username, email, password, firstName, lastName } = userData;
    
    // Перевіряємо чи користувач з таким email існує
    const existingUser = await UserModel.findOne({ email });
    if (existingUser) {
      throw new Error('Користувач з таким email вже існує');
    }
    
    // Хешуємо пароль
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Генеруємо наступний ID
    const lastUser = await UserModel.findOne({}, {}, { sort: { _id: -1 } });
    const nextId = lastUser ? lastUser._id + 1 : 1;
    
    // Створюємо нового користувача через модель
    const newUser = new UserModel({
      _id: nextId,
      username,
      email,
      password: hashedPassword,
      role: 'user',
      firstName: firstName || '',
      lastName: lastName || ''
    });
    
    const savedUser = await newUser.save();
    
    if (savedUser) {
      // Повертаємо користувача без пароля з повними даними
      return {
        id: savedUser._id,
        username: savedUser.username,
        email: savedUser.email,
        role: savedUser.role,
        firstName: savedUser.firstName || '',
        lastName: savedUser.lastName || '',
        isActive: savedUser.isActive !== undefined ? savedUser.isActive : true,
        createdAt: savedUser.createdAt,
        updatedAt: savedUser.updatedAt
      };
    } else {
      throw new Error('Помилка створення користувача в базі даних');
    }
    
  } catch (error) {
    console.error('Помилка створення користувача:', error);
    throw error;
  }
};
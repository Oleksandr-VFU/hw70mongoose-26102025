import mongoose from 'mongoose';

/**
 * Mongoose User Schema - схема для колекції користувачів
 */
const userSchema = new mongoose.Schema({
  _id: {
    type: Number,
    required: true
  },
  name: {
    type: String,
    required: [true, 'Ім\'я користувача є обов\'язковим'],
    trim: true,
    minlength: [2, 'Ім\'я повинно містити мінімум 2 символи'],
    maxlength: [50, 'Ім\'я не може перевищувати 50 символів']
  },
  email: {
    type: String,
    required: [true, 'Email є обов\'язковим'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Некоректний формат email']
  },
  password: {
    type: String,
    required: [true, 'Пароль є обов\'язковим'],
    minlength: [6, 'Пароль повинен містити мінімум 6 символів']
  },
  role: {
    type: String,
    enum: {
      values: ['admin', 'user', 'editor', 'moderator'],
      message: 'Роль повинна бути одна з: admin, user, editor, moderator'
    },
    default: 'user'
  },
  age: {
    type: Number,
    min: [13, 'Вік повинен бути мінімум 13 років'],
    max: [120, 'Вік не може перевищувати 120 років']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  collection: 'users',
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' }
});

// Індекси для оптимізації
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ isActive: 1, role: 1 });

/**
 * Mongoose User Model
 */
export const UserModel = mongoose.model('User', userSchema);
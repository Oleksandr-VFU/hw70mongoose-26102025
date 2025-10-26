import mongoose from 'mongoose';

/**
 * Mongoose Article Schema - схема для колекції статей
 */
const articleSchema = new mongoose.Schema({
  _id: {
    type: Number,
    required: true
  },
  title: {
    type: String,
    required: [true, 'Заголовок статті є обов\'язковим'],
    trim: true,
    minlength: [5, 'Заголовок повинен містити мінімум 5 символів'],
    maxlength: [200, 'Заголовок не може перевищувати 200 символів']
  },
  content: {
    type: String,
    required: [true, 'Контент статті є обов\'язковим'],
    minlength: [10, 'Контент повинен містити мінімум 10 символів']
  },
  author: {
    type: String,
    required: [true, 'Автор статті є обов\'язковим'],
    trim: true
  },
  authorId: {
    type: Number,
    required: [true, 'ID автора є обов\'язковим'],
    ref: 'User'
  },
  category: {
    type: String,
    required: [true, 'Категорія статті є обов\'язковою'],
    enum: {
      values: ['Технології', 'Спорт', 'Освіта', 'Мистецтво', 'Наука', 'Бізнес', 'Здоров\'я', 'Подорожі', 'Їжа', 'Загальне'],
      message: 'Категорія повинна бути одна з допустимих значень'
    },
    default: 'Загальне'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  isPublished: {
    type: Boolean,
    default: true
  },
  views: {
    type: Number,
    default: 0,
    min: [0, 'Кількість переглядів не може бути від\'ємною']
  },
  likes: {
    type: Number,
    default: 0,
    min: [0, 'Кількість лайків не може бути від\'ємною']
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
  collection: 'articles',
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' }
});

// Індекси для оптимізації
articleSchema.index({ isPublished: 1 });
articleSchema.index({ category: 1 });
articleSchema.index({ authorId: 1 });
articleSchema.index({ createdAt: -1 });
articleSchema.index({ isPublished: 1, category: 1 });
articleSchema.index({ tags: 1 });

/**
 * Mongoose Article Model
 */
export const ArticleModel = mongoose.model('Article', articleSchema);
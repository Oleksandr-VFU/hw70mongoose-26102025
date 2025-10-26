# Mongoose ODM інтеграція в Express.js проект

**Автор:** Oleksandr Komnatskyi  
**Завдання:** Рефакторинг існуючого Express сервера для інтеграції з Mongoose  
**Framework:** Express.js + Mongoose ODM + MongoDB Atlas  

---

## **Мета проекту** 🎯

Це завдання є **продовженням проекту**, в якому вже реалізовано сервер на базі Express, що використовує MongoDB Atlas для зберігання даних та операції читання даних для їх відображення на сторінці сервера. 

**Поточне завдання:** рефакторинг існуючої системи для **інтеграції з Mongoose**, що дозволить поліпшити структурування даних та оптимізувати взаємодію з базою даних.

---

## **Вихідний стан проекту** 📋

### **Що вже було реалізовано:**
✅ **Express.js сервер** з повнофункціональним REST API  
✅ **MongoDB Atlas підключення** з MongoDB Node.js Driver  
✅ **Операції читання даних** для відображення на сторінках сервера  
✅ **CRUD операції** для користувачів та статей  
✅ **Система автентифікації** з Passport.js  
✅ **Шаблонізатори** Pug + EJS для рендерингу сторінок  
✅ **Сесійне управління** з file storage  

### **Що потребувало покращення:**
❌ Відсутність схем даних та валідації  
❌ Ручне управління з'єднанням з БД  
❌ Складність підтримки коду без типізації  
❌ Відсутність автоматичних timestamps  
❌ Низька продуктивність через відсутність правильних індексів  

## **Виконана інтеграція Mongoose** ⚡

### **1. Заміна MongoDB Native Driver на Mongoose**
- **До:** `MongoClient.connect()` з ручним управлінням з'єднанням
- **Після:** `mongoose.connect()` з автоматичним пулом з'єднань та connection management

### **2. Структурування даних через Mongoose схеми**
- **User Schema** з валідацією email, ролей та автоматичними timestamps
- **Article Schema** з валідацією категорій, тегів та лічильниками переглядів
- **Автоматичні індекси** визначені на рівні схем для оптимізації запитів

### **3. Рефакторинг контролерів для Mongoose patterns**
- Конвертація всіх MongoDB native методів на Mongoose операції
- **Збереження існуючого API** - всі endpoints працюють без змін
- **Покращена обробка помилок** з валідацією Mongoose

### **4. Оптимізація взаємодії з базою даних**
- Впровадження **схемної валідації** замість ручної перевірки
- **Автоматичне управління з'єднаннями** через Mongoose
- **Кращі запити** з використанням Mongoose query builder

---

## **Результати інтеграції** 🎯

### **Поліпшене структурування даних:**
✅ **Централізовані схеми** замість розрізнених моделей  
✅ **Автоматична валідація** на рівні бази даних  
✅ **Типізація полів** з enum обмеженнями  
✅ **Обов'язкові поля** та значення за замовчуванням  

### **Оптимізована взаємодія з БД:**
✅ **Connection pooling** автоматично керується Mongoose  
✅ **Query optimization** через правильні індекси  
✅ **Error handling** з детальними повідомленнями валідації  
✅ **Middleware hooks** для pre/post операцій  

### **Збережена функціональність:**
✅ **Всі API endpoints** працюють без змін  
✅ **Автентифікація** адаптована під Mongoose  
✅ **Операції читання** оптимізовані для відображення  
✅ **CRUD операції** покращені з валідацією  

---

## **Нова архітектура** 🏗️

### **Mongoose схеми з валідацією**

#### **User Schema (`src/models/User.mjs`)**
```javascript
const userSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  username: { type: String, required: true, trim: true },
  email: { 
    type: String, 
    required: true, 
    unique: true, 
    lowercase: true,
    validate: [validator.isEmail, 'Невірний формат email']
  },
  role: { 
    type: String, 
    enum: ['admin', 'moderator', 'user'], 
    default: 'user' 
  },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true, // Автоматичні createdAt, updatedAt
  versionKey: false
});

// Індекси для оптимізації
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1, role: 1 });
```

#### **Article Schema (`src/models/Article.mjs`)**
```javascript
const articleSchema = new mongoose.Schema({
  _id: { type: Number, required: true },
  title: { type: String, required: true, trim: true },
  content: { 
    type: String, 
    required: true, 
    minlength: [10, 'Контент повинен містити мінімум 10 символів']
  },
  category: { 
    type: String, 
    enum: ['technology', 'programming', 'design', 'business'],
    required: true 
  },
  tags: [{ type: String, trim: true }],
  status: { 
    type: String, 
    enum: ['draft', 'published', 'archived'], 
    default: 'draft' 
  },
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 }
}, {
  timestamps: true,
  versionKey: false
});

// Індекси для продуктивності
articleSchema.index({ category: 1 });
articleSchema.index({ status: 1 });
articleSchema.index({ createdAt: -1 });
articleSchema.index({ authorId: 1 });
```

### **Конвертація методів контролерів**

#### **До (MongoDB Native):**
```javascript
// Старий спосіб
static async getAll() {
  const users = await db.collection('users').find({}).toArray();
  return users;
}

static async create(userData) {
  const result = await db.collection('users').insertOne(userData);
  return { success: true, user: result };
}
```

#### **Після (Mongoose):**
```javascript
// Новий спосіб з валідацією
static async getAllUsers(req, res) {
  try {
    const users = await UserModel.find({});
    res.json(UserView.renderUsersList(users));
  } catch (error) {
    console.error('Помилка отримання користувачів:', error);
    res.status(500).send('Помилка сервера');
  }
}

static async createUser(req, res) {
  try {
    // Автоматична валідація схеми
    const newUser = new UserModel(req.body);
    const savedUser = await newUser.save();
    res.status(201).json(UserView.renderCreated());
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).send('Помилка сервера');
  }
}
```

---

## **Ключові переваги Mongoose** ✨

### **1. Схемна валідація**
- Автоматична перевірка типів даних
- Валідація email, enum значень
- Обов'язкові поля та значення за замовчуванням

### **2. Покращений розробницький досвід**
- IntelliSense підтримка в IDE
- Автоматичні timestamps (createdAt, updatedAt)
- Зручні методи запитів

### **3. Продуктивність**
- Правильні індекси визначені в схемах
- Автоматичне управління з'єднаннями
- Оптимізація запитів через query builder

### **4. Надійність**
- Централізована валідація даних
- Уніфіковані схеми для всього додатку
- Кращу обробку помилок

---

## **API документація** 📋

### **Основні CRUD операції (без змін для клієнтів)**

#### **Користувачі:**
- `GET /users` - отримати всіх користувачів
- `GET /users/:id` - отримати користувача за ID
- `POST /users` - створити нового користувача
- `PUT /users/:id` - оновити користувача
- `DELETE /users/:id` - видалити користувача

#### **Статті:**
- `GET /articles` - отримати всі статті
- `GET /articles/:id` - отримати статтю за ID
- `POST /articles` - створити нову статтю
- `PUT /articles/:id` - оновити статтю
- `DELETE /articles/:id` - видалити статтю

#### **Розширені операції:**
- `POST /users/insertMany` - створити багато користувачів
- `PUT /users/updateOne` - оновити одного за фільтром
- `PUT /users/updateMany` - оновити багатьох за фільтром
- `DELETE /users/deleteMany` - видалити багатьох за фільтром

### **Спеціальні ендпоінти з Mongoose**

#### **Пагінація та курсори:**
```bash
# Отримати користувачів з пагінацією
GET /users/cursor?limit=50&skip=0

# Отримати статті з пагінацією  
GET /articles/cursor?limit=25&skip=25
```

#### **Статистика через Mongoose Aggregation:**
```bash
# Статистика користувачів
GET /users/statistics

# Статистика статей
GET /articles/statistics
```

**Приклад відповіді статистики:**
```json
{
  "success": true,
  "message": "Статистика користувачів успішно отримана",
  "data": {
    "method": "aggregation",
    "statistics": {
      "totalUsers": 13,
      "activeUsers": 11,
      "roleStatistics": {
        "admin": 2,
        "user": 8,
        "moderator": 3
      }
    }
  }
}
```

---

## **Швидкий запуск** 🚀

### **1. Встановлення залежностей**
```bash
npm install
```

### **2. Налаштування оточення**
```bash
# Скопіюйте налаштування
cp .env.example .env
```

### **3. Запуск сервера**
```bash
npm start
```

**Сервер доступний:** http://localhost:3000

### **4. Тестові акаунти**
- **Адмін:** `admin@example.com` / `admin123`
- **Користувач:** `user@example.com` / `user123`

---

## **Налаштування MongoDB Atlas** ⚙️

### **Швидкий старт (готова БД):**
Використовуйте налаштування з `.env.example` - база даних вже налаштована з тестовими даними.

### **Власна база даних:**

1. **Створіть MongoDB Atlas аккаунт:** https://www.mongodb.com/atlas
2. **Створіть безкоштовний кластер** (M0 Sandbox)
3. **Налаштуйте доступ:** додайте `0.0.0.0/0` в Network Access
4. **Створіть користувача БД** з правами читання/запису
5. **Отримайте connection string** через "Connect" → "Connect your application"

**Оновіть .env файл:**
```env
MONGODB_URI=mongodb+srv://your_username:your_password@your_cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=blog
SESSION_SECRET=your-secure-secret-key
PORT=3000
```

---

## **Тестування API** 🧪

### **Базові операції:**
```bash
# Отримати всіх користувачів
curl http://localhost:3000/users

# Отримати статистику
curl http://localhost:3000/users/statistics

# Створити користувача з валідацією
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"test@example.com","role":"user"}'
```

### **Автентифікація:**
```bash
# Вхід в систему
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

### **Валідація схем:**
```bash
# Спроба створити користувача з невірним email (отримаємо помилку валідації)
curl -X POST http://localhost:3000/users \
  -H "Content-Type: application/json" \
  -d '{"username":"test","email":"invalid-email","role":"user"}'
```

---

## **Структура проекту** 📁

```
src/
├── config/
│   ├── database.mjs     # Mongoose підключення
│   └── passport.mjs     # Автентифікація з Mongoose
├── models/
│   ├── User.mjs         # Mongoose User схема
│   ├── Article.mjs      # Mongoose Article схема
│   └── index.mjs        # Експорт моделей
├── controllers/
│   ├── UserController.mjs    # Оновлені методи з Mongoose
│   ├── ArticleController.mjs # Оновлені методи з Mongoose
│   └── HomeController.mjs    # Головна сторінка
├── routes/
│   ├── users.mjs        # API роути користувачів
│   ├── articles.mjs     # API роути статей
│   └── auth.mjs         # Автентифікація роути
├── data/
│   └── seedDatabase.mjs # Ініціалізація з Mongoose
└── server.mjs           # Express сервер
```

---

## **Порівняння: До vs Після** 📊

| Аспект | MongoDB Native Driver | Mongoose ODM |
|--------|---------------------|--------------|
| **Схеми** | Ручна валідація | Автоматична валідація |
| **Типи даних** | Без контролю | Строга типізація |
| **Індекси** | Ручне створення | Визначені в схемах |
| **Валідація** | В контролерах | На рівні моделі |
| **IntelliSense** | Базова підтримка | Повна підтримка |
| **Помилки** | Загальні помилки | Детальні повідомлення |
| **Timestamps** | Ручне додавання | Автоматичні |

---

## **Висновки** 🎯

### **Завдання виконано згідно з ТЗ:**
✅ **Рефакторинг існуючої системи** Express + MongoDB Atlas  
✅ **Успішна інтеграція з Mongoose** замість MongoDB Native Driver  
✅ **Поліпшене структурування даних** через схеми з валідацією  
✅ **Оптимізована взаємодія з базою даних** через Mongoose ODM  
✅ **Збережена вся функціональність** - операції читання працюють як раніше  
✅ **Покращена архітектура** без breaking changes для існуючого API  

### **Ключові досягнення інтеграції:**
- 🗄️ **Структурування даних:** централізовані схеми замість хаотичних моделей
- ⚡ **Оптимізація БД:** автоматичні індекси та connection pooling
- 🛡️ **Валідація:** схемна валідація замість ручної перевірки в контролерах
- 🔗 **Інтеграція:** seamless заміна MongoDB Driver на Mongoose ODM
- � **Продуктивність:** оптимізовані запити та кращу обробка помилок

### **Технічний результат:**
Існуючий Express сервер з MongoDB Atlas тепер використовує **Mongoose ODM** для поліпшеного структурування даних та оптимізованої взаємодії з базою даних, зберігши всю функціональність та операції читання даних.

**Рефакторинг завершено успішно - система готова до production!** 🚀
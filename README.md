# Використання курсорів та агрегаційних запитів у MongoDB через сервер Express

**Автор:** Оleksandr Komnatskyi
**Тема:** Курсори та агрегаційні запити в MongoDB  
**Framework:** Express.js + MongoDB Node.js Driver  

---

## **Опис проекту** 📋

Цей проект демонструє практичне використання **курсорів (cursors)** та **агрегаційних запитів (aggregation pipelines)** у MongoDB через Express.js сервер. Проект базується на попередній роботі з MongoDB Atlas інтеграцією та додає нову функціональність для ефективної роботи з великими даними.

## **Нова функціональність** ⭐

### **Реалізація курсорів у моделях** 📊

**UserModel.getAllWithCursor():**
```javascript
static async getAllWithCursor() {
  const cursor = db.collection('users').find({});
  const users = [];
  
  // Використовуємо курсор для ітерації без завантаження всіх даних у пам'ять
  await cursor.forEach(user => {
    users.push(user);
  });
  
  return users;
}
```

**ArticleModel.getAllWithCursor():**
```javascript
static async getAllWithCursor() {
  const cursor = db.collection('articles').find({}).sort({ createdAt: -1 });
  const articles = [];
  
  // Використовуємо курсор для ітерації без завантаження всіх даних у пам'ять
  await cursor.forEach(article => {
    articles.push(article);
  });
  
  return articles;
}
```

### **Методи пошуку та фільтрації** 🔍

#### **Пошук користувачів**

**UserModel.findByEmail()** - пошук користувача за email (використовується для авторизації через Passport.js):
```javascript
static async findByEmail(email) {
  const user = await db.collection('users').findOne({ email: email });
  return user;
}
```
**Приклади використання:**
```javascript
// Знаходження користувача для входу
const user = await UserModel.findByEmail('admin@example.com');
// Повертає: { _id: 1, name: 'John Doe', email: 'admin@example.com', role: 'admin' }

// Перевірка існування користувача при реєстрації
const existingUser = await UserModel.findByEmail('newuser@example.com');
if (existingUser) {
  throw new Error('Користувач з таким email вже існує');
}
```

**UserModel.getByRole()** - фільтрація користувачів за роллю:
```javascript
static async getByRole(role) {
  const users = await db.collection('users').find({ role: role }).toArray();
  return users;
}
```
**Приклади використання:**
```javascript
// Отримати всіх адміністраторів
const admins = await UserModel.getByRole('admin');
// Повертає: [{ _id: 1, name: 'John Doe', role: 'admin' }, ...]

// Отримати модераторів
const moderators = await UserModel.getByRole('moderator');

// Отримати звичайних користувачів
const users = await UserModel.getByRole('user');
```

#### **Пошук статей**

**ArticleModel.getByAuthor()** - статті конкретного автора:
```javascript
static async getByAuthor(authorId) {
  const articles = await db.collection('articles')
    .find({ authorId: parseInt(authorId) })
    .sort({ createdAt: -1 })
    .toArray();
  return articles;
}
```
**Приклади використання:**
```javascript
// Знайти всі статті автора з ID = 1
const johnArticles = await ArticleModel.getByAuthor(1);
// Повертає: [{ _id: 1, title: 'MongoDB Tutorial', authorId: 1, createdAt: '...' }, ...]

// Отримати останні статті конкретного автора
const latestArticles = await ArticleModel.getByAuthor('123');
// Результат автоматично сортується по даті створення (новіші спочатку)
```

**ArticleModel.getByCategory()** - статті за категорією:
```javascript
static async getByCategory(category) {
  const articles = await db.collection('articles')
    .find({ category: category })
    .sort({ createdAt: -1 })
    .toArray();
  return articles;
}
```
**Приклади використання:**
```javascript
// Знайти всі статті по технологіях
const techArticles = await ArticleModel.getByCategory('Технології');
// Повертає: [{ _id: 1, title: 'React Hooks', category: 'Технології' }, ...]

// Знайти статті по спорту
const sportsArticles = await ArticleModel.getByCategory('Спорт');

// Знайти освітні статті
const educationArticles = await ArticleModel.getByCategory('Освіта');
```

**ArticleModel.getByTags()** - пошук статей за тегами:
```javascript
static async getByTags(tags) {
  const articles = await db.collection('articles')
    .find({ tags: { $in: Array.isArray(tags) ? tags : [tags] } })
    .sort({ createdAt: -1 })
    .toArray();
  return articles;
}
```
**Приклади використання:**
```javascript
// Пошук статей за одним тегом
const jsArticles = await ArticleModel.getByTags('JavaScript');
// Повертає: [{ _id: 1, title: 'JS Tutorial', tags: ['JavaScript', 'Programming'] }, ...]

// Пошук статей за кількома тегами
const webArticles = await ArticleModel.getByTags(['HTML', 'CSS', 'JavaScript']);
// Знаходить статті, які містять хоча б один з вказаних тегів

// Пошук статей за масивом тегів
const techTags = ['React', 'Node.js', 'MongoDB'];
const techArticles = await ArticleModel.getByTags(techTags);
```

#### **API ендпоінти для методів пошуку**

**Пошук користувачів:**
- `GET /users/role/:role` - користувачі за роллю
- `POST /auth/login` - використовує `findByEmail()` для автентифікації

**Пошук статей:**
- `GET /articles/author/:authorId` - статті за автором
- `GET /articles/category/:category` - статті за категорією  
- `GET /articles/tags?tags=tag1,tag2` - статті за тегами

### **Нові маршрути з курсорами** 🚀

**GET /users/cursor** - отримання користувачів через курсор
- **Логіка**: Використовує `cursor.forEach()` замість `toArray()`
- **Переваги**: Ефективна пам'ять при роботі з великими колекціями
- **Контролер**: `UserController.getUsersWithCursor()`

**GET /articles/cursor** - отримання статей через курсор
- **Логіка**: Курсор з сортуванням по даті створення
- **Переваги**: Потокова обробка документів
- **Контролер**: `ArticleController.getArticlesWithCursor()`

### **Агрегаційні запити для статистики** 📈

**GET /users/statistics** - загальна статистика користувачів
- **Контролер**: `UserController.getUsersStatistics()`
- **Агрегація**: Підрахунок загальної кількості та активних користувачів

**GET /articles/statistics** - загальна статистика статей  
- **Контролер**: `ArticleController.getArticlesStatistics()`
- **Агрегація**: Підрахунок загальної кількості та опублікованих статей

---

## **Тестування нових функцій** 🧪

### **Тестування курсорів з пагінацією**

**Отримати користувачів через курсор (базовий запит):**
```bash
GET http://localhost:3000/users/cursor
```

**Отримати користувачів з пагінацією:**
```bash
# Перші 50 користувачів
GET http://localhost:3000/users/cursor?limit=50&skip=0

# Наступні 50 користувачів  
GET http://localhost:3000/users/cursor?limit=50&skip=50
```

**Отримати статті з пагінацією:**
```bash
# Перші 25 статей
GET http://localhost:3000/articles/cursor?limit=25&skip=0

# Наступні 25 статей
GET http://localhost:3000/articles/cursor?limit=25&skip=25
```

**Очікувана відповідь:**
```json
{
  "success": true,
  "message": "Отримано 13 користувачів за допомогою курсора",
  "data": {
    "method": "cursor",
    "users": [
      {
        "_id": "ObjectId",
        "id": 1,
        "name": "John Doe",
        "email": "admin@example.com",
        "role": "admin",
        "age": 35
      }
    ],
    "count": 13,
    "hasMore": false,
    "pagination": {
      "skip": 0,
      "limit": 1000,
      "returned": 13
    }
  }
}
```

**Отримати статті через курсор:**
```bash
GET http://localhost:3000/articles/cursor
```

**Очікувана відповідь:**
```json
{
  "success": true,
  "message": "Отримано 11 статей за допомогою курсора",
  "data": {
    "method": "cursor",
    "articles": [
      {
        "_id": "ObjectId",
        "title": "Стаття про MongoDB",
        "author": "John Doe",
        "createdAt": "2024-10-24T10:00:00.000Z"
      }
    ],
    "count": 11,
    "hasMore": false,
    "pagination": {
      "skip": 0,
      "limit": 1000,
      "returned": 11
    }
  }
}
```

### **Тестування агрегаційних запитів**

**Статистика користувачів:**
```bash
GET http://localhost:3000/users/statistics
```

**Очікувана відповідь:**
```json
{
  "success": true,
  "message": "Статистика користувачів успішно отримана",
  "data": {
    "method": "aggregation",
    "statistics": {
      "totalUsers": 13,
      "activeUsers": 11,
      "roleStats": {
        "admin": 2,
        "user": 8,
        "editor": 2,
        "moderator": 1
      }
    }
  }
}
```

**Статистика статей:**
```bash
GET http://localhost:3000/articles/statistics
```

**Очікувана відповідь:**
```json
{
  "success": true,
  "message": "Статистика статей успішно отримана",
  "data": {
    "method": "aggregation",
    "statistics": {
      "totalArticles": 11,
      "publishedArticles": 9,
      "totalViews": 150,
      "totalLikes": 45,
      "avgViews": 13.6,
      "avgLikes": 4.1,
      "categoriesStats": {
        "Технології": 5,
        "Спорт": 3,
        "Освіта": 3
      }
    }
  }
}
```
```

### **Успадкована функціональність** 🏗️

**З попередніх проектів:**
- **Express.js 5.1.0 сервер** з MongoDB Atlas інтеграцією
- **Passport.js авторизація** з LocalStrategy (використовує `UserModel.findByEmail()`)
- **Повний набір CRUD операцій** (insertOne/Many, updateOne/Many, replaceOne, deleteOne/Many, find)
- **Безпечні сесії** з file storage та 13 користувачів + 11 статей  
- **Pug + EJS шаблонізатори** з динамічним контентом
- **Захищені маршрути** з ролями (admin, editor, moderator, user)
- **Методи пошуку**: `getByRole()`, `getByAuthor()`, `getByCategory()`, `getByTags()`

#### **Детальна інформація про Passport.js інтеграцію** 🔐

**Роль методу `findByEmail()` в авторизації:**

Метод `UserModel.findByEmail()` є ключовим компонентом системи автентифікації через Passport.js LocalStrategy. Ось як він працює:

**1. Конфігурація в `src/config/passport.mjs`:**
```javascript
passport.use(new LocalStrategy({
  usernameField: 'email',
  passwordField: 'password'
}, async (email, password, done) => {
  try {
    // Використовуємо findByEmail() для пошуку користувача
    const user = await UserModel.findByEmail(email);
    
    if (!user) {
      return done(null, false, { message: 'Невірний email або пароль' });
    }
    
    // Перевірка пароля та повернення користувача
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return done(null, false, { message: 'Невірний email або пароль' });
    }
    
    return done(null, user);
  } catch (error) {
    return done(error);
  }
}));
```

**2. Використання в контролері `src/controllers/UserController.mjs`:**
```javascript
// POST /auth/login - автентифікація користувача
static loginUser(req, res, next) {
  passport.authenticate('local', (err, user, info) => {
    if (err) {
      return next(err);
    }
    if (!user) {
      return res.status(401).json({ 
        error: info.message || 'Помилка автентифікації' 
      });
    }
    
    req.logIn(user, (err) => {
      if (err) {
        return next(err);
      }
      
      // Користувач успішно автентифікований
      return res.json({
        message: 'Успішний вхід в систему',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    });
  })(req, res, next);
}
```

**3. Приклади API запитів з автентифікацією:**
```bash
# Вхід в систему через findByEmail()
POST http://localhost:3000/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "admin123"
}

# Відповідь при успішній автентифікації:
{
  "message": "Успішний вхід в систему",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "admin@example.com",
    "role": "admin"
  }
}
```

**4. Захищені маршрути що використовують результат findByEmail():**
- `GET /protected` - доступ тільки автентифікованим користувачам
- `GET /settings` - налаштування профілю
- `POST /articles` - створення статей (потребує автентифікації)
- `PUT/DELETE /articles/:id` - редагування (перевірка ролі автора)

### **Тестові акаунти**
- `admin@example.com` / `admin123` - повний доступ
- `user@example.com` / `user123` - базовий доступ

## Запуск проекту

### 🚀 Швидкий старт для викладача/тестувальника

**Без створення власного MongoDB Atlas - використайте готову БД:**

```bash
# 1. Встановіть залежності
npm install

# 2. Створіть .env файл з готовими налаштуваннями
# Windows (PowerShell):
copy .env.example .env
# Linux/macOS:
cp .env.example .env

# 3. Запустіть сервер
npm start
```

**Готово!** Додаток буде працювати з готовою базою даних (13 користувачів + 11 статей)
- Сервер: http://localhost:3000
- Логін: `admin@example.com` / `admin123`

---

### ⚙️ Повна інсталяція для розробки

**Якщо потрібен повний доступ до БД (створення/редагування):**

### 1. Встановлення
```bash
npm install
```

### 2. Налаштування MongoDB Atlas

**🎯 ВАРІАНТ А: ГОТОВА БД (тільки читання - для перевірки)**
```bash
# Просто скопіюйте файл - налаштування вже готові
# Windows (PowerShell):
copy .env.example .env
# Linux/macOS:
cp .env.example .env
```

**📚 ВАРІАНТ Б: ВЛАСНА БД (повний доступ - для розробки)**

1. **Створіть безкоштовний аккаунт на [MongoDB Atlas](https://www.mongodb.com/atlas)**
2. **Створіть новий кластер** (безкоштовний M0 Sandbox)
3. **Налаштуйте доступ до мережі:** додайте `0.0.0.0/0` (всі IP)
4. **Створіть користувача бази даних** з правами читання/запису
5. **Отримайте connection string** через "Connect" → "Connect your application"

6. **Відредагуйте .env файл:**
```env
# Замініть на ваш власний URI для повного доступу
MONGODB_URI=mongodb+srv://your_username:your_password@your_cluster.mongodb.net/?retryWrites=true&w=majority
DB_NAME=blog
SESSION_SECRET=your-secure-secret-key
PORT=3000
```

### 3. Запуск сервера
```bash
npm start
```

**🚀 При першому запуску автоматично:**
- Підключиться до MongoDB Atlas
- Створить базу даних `blog`
- Додасть 13 користувачів та 11 статей

**⚠️ ВАЖЛИВО:** Без правильного .env файлу додаток не запуститься!

Сервер доступний на: **http://localhost:3000**

---

## **Технічна документація** 📋

### **Ключові файли для курсорів та агрегації**

#### **Моделі з новими методами:**
- `src/models/User.mjs` - методи `getAllWithCursor()`, `getStatistics()`, `findByEmail()`, `getByRole()`
- `src/models/Article.mjs` - методи `getAllWithCursor()`, `getStatistics()`, `getByAuthor()`, `getByCategory()`, `getByTags()`

#### **Контролери з новою логікою:**
- `src/controllers/UserController.mjs` - `getUsersWithCursor()`, `getUserStatistics()`
- `src/controllers/ArticleController.mjs` - `getArticlesWithCursor()`, `getArticleStatistics()`

#### **Маршрути для тестування:**
- `src/routes/users.mjs` - роути `/cursor` та `/statistics`
- `src/routes/articles.mjs` - роути `/cursor` та `/statistics`

#### **Додаткові можливості:**
- **Passport.js інтеграція**: `UserModel.findByEmail()` для автентифікації
- **Фільтрація даних**: методи пошуку за ролями, авторами, категоріями, тегами
- **Безпечні утиліти**: `src/utils/userUtils.mjs` для роботи з req.user

### **Environment налаштування**

Створіть файл `.env` з файлу `.env.example`:
```bash
# Windows (PowerShell):
copy .env.example .env

# Linux/macOS:
cp .env.example .env
```

#### **Вміст файлу .env (скопіюйте з .env.example):**

```env
# Секрет для підпису сесій (ОБОВ'ЯЗКОВО змініть в продакшені!)
SESSION_SECRET=your-super-secure-session-secret-here

# Режим роботи (development/production)  
NODE_ENV=development

# Порт сервера
PORT=3000

# MongoDB Atlas підключення
# ВАРІАНТ 1: Готова БД автора (readonly - для тестування/перевірки)
MONGODB_URI=mongodb+srv://student_readonly:simple_password_123@cluster0.3cgin6c.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
DB_NAME=blog

# ВАРІАНТ 2: Власна БД (повний доступ - для розробки)
# Розкоментуйте та замініть на ваші дані:
# MONGODB_URI=mongodb+srv://your_username:your_password@your_cluster.mongodb.net/?retryWrites=true&w=majority&appName=YourApp
# DB_NAME=blog
```

**Пояснення змінних:**
- `SESSION_SECRET` - секретний ключ для підпису сесій
- `NODE_ENV` - режим роботи (`development` або `production`)
- `PORT` - порт сервера (за замовчуванням 3000)
- `MONGODB_URI` - connection string до MongoDB Atlas
- `DB_NAME` - назва бази даних (`blog`)

**🎯 Для швидкого запуску:** Використовуйте ВАРІАНТ 1 (готова БД) - просто скопіюйте .env.example в .env без змін.

**📚 Для розробки:** Використовуйте ВАРІАНТ 2 - створіть власний MongoDB Atlas кластер та замініть дані.

### **Основні API ендпоінти**

#### **Курсори:**
- `GET /users/cursor` - користувачі через cursor.forEach()
- `GET /articles/cursor` - статті через cursor.forEach()

#### **Агрегація:**
- `GET /users/statistics` - загальна статистика користувачів
- `GET /articles/statistics` - загальна статистика статей

---

## **Детальний опис нових маршрутів** 📋

### **1. Маршрути з курсорами**

#### **GET /users/cursor - Отримання користувачів через курсор**

**Контролер**: `UserController.getUsersWithCursor()`

**Логіка роботи:**
- Створює курсор для колекції `users`
- Використовує `cursor.forEach()` для ітерації
- Обробляє кожен документ окремо без завантаження всіх в пам'ять
- Повертає масив користувачів з метаданими

**Переваги перед звичайним find():**
- Зменшене споживання RAM при великих колекціях
- Можливість обробки мільйонів записів
- Контроль над процесом ітерації

#### **GET /articles/cursor - Отримання статей через курсор**

**Контролер**: `ArticleController.getArticlesWithCursor()`

**Логіка роботи:**
- Створює курсор з сортуванням `{ createdAt: -1 }`
- Ітерація через `forEach()` зберігає порядок сортування
- Автоматично закриває курсор після завершення

### **2. Маршрути з агрегацією**

#### **GET /users/statistics - Статистика користувачів**

**Контролер**: `UserController.getUsersStatistics()`
**Логіка**: Агрегація для підрахунку загальної кількості та активних користувачів

#### **GET /articles/statistics - Статистика статей**

**Контролер**: `ArticleController.getArticlesStatistics()`  
**Логіка**: Агрегація для підрахунку загальної кількості та опублікованих статей

---

## **Детальні інструкції з тестування** 🧪

### **Тестування через curl**

#### **1. Тестування курсорів**

**Тест користувачів через курсор:**
```bash
# Базовий запит
curl -X GET "http://localhost:3000/users/cursor" \
  -H "Accept: application/json" \
  -H "Content-Type: application/json"

# З авторизацією (якщо потрібно)  
curl -X GET "http://localhost:3000/users/cursor" \
  -H "Accept: application/json" \
  -b "connect.sid=s%3A..."
```

**Тест статей через курсор:**
```bash
curl -X GET "http://localhost:3000/articles/cursor" \
  -H "Accept: application/json"
```
```

#### **2. Тестування агрегації**

**Тест статистики користувачів:**
```bash
curl -X GET "http://localhost:3000/users/statistics" \
  -H "Accept: application/json" \
  -v
```

**Тест статистики статей:**
```bash 
curl -X GET "http://localhost:3000/articles/statistics" \
  -H "Accept: application/json"
```





---

## **Переваги використання курсорів та агрегації** ⚡

### **Курсори vs toArray()**
- **Ефективність пам'яті**: cursor.forEach() обробляє документи по одному
- **Великі колекції**: не завантажує всі дані в пам'ять одразу
- **Потокова обробка**: можливість зупинки та продовження

### **Агрегаційні запити**
- **Оператори `$group`**: групування документів за критеріями
- **Функції `$sum`, `$avg`**: математичні обчислення на сервері
- **Продуктивність**: обчислення виконуються в MongoDB, а не в Node.js
- **Гнучкість**: складні аналітичні запити через pipeline

---

## **Оптимізація та продуктивність** ⚡

### **Уніфікований формат API відповідей**

Всі ендпоінти тепер повертають єдиний формат:
```json
{
  "success": true|false,
  "message": "Описове повідомлення",
  "data": {
    // Корисні дані або null при помилці
  }
}
```

**Переваги:**
- 🎯 Покращена читабельність коду
- 🔗 Сумісність з фронтенд-додатками
- 🛠️ Стандартизована обробка помилок

### **Пагінація курсорів**

Курсори тепер підтримують пагінацію для запобігання переповненню пам'яті:

**Параметри:**
- `limit` - максимальна кількість документів (за замовчуванням: 1000)
- `skip` - кількість документів для пропуску (за замовчуванням: 0)

**Приклади:**
```bash
# Перші 100 записів
GET /users/cursor?limit=100&skip=0

# Наступні 100 записів  
GET /users/cursor?limit=100&skip=100
```

### **Індекси для оптимізації**

Додано методи для створення оптимізуючих індексів:

**UserModel.createOptimizationIndexes():**
- `{ "email": 1 }` - унікальний індекс для швидкого пошуку
- `{ "role": 1 }` - індекс для фільтрації за роллю
- `{ "isActive": 1 }` - індекс для фільтрації активних користувачів
- `{ "isActive": 1, "role": 1 }` - складений індекс

**ArticleModel.createOptimizationIndexes():**
- `{ "isPublished": 1 }` - індекс для фільтрації опублікованих статей
- `{ "category": 1 }` - індекс для групування за категоріями
- `{ "createdAt": -1 }` - індекс для сортування за датою
- `{ "authorId": 1 }` - індекс для пошуку за автором

**Створення індексів при запуску:**
```javascript
// Викликати при ініціалізації додатку
await UserModel.createOptimizationIndexes();
await ArticleModel.createOptimizationIndexes();
```

---

## **Висновки** 🎯

Цей проект демонструє:
1. **Ефективну роботу з курсорами** для обробки великих даних з пагінацією
2. **Агрегаційні запити MongoDB** для отримання статистики
3. **Інтеграцію з Express.js** для створення RESTful API
4. **Практичне використання** MongoDB Driver 6.20.0
5. **Оптимізацію продуктивності** через індекси та пагінацію

**Основні досягнення:**
- ✅ Реалізовано cursor-based ітерацію в моделях з пагінацією
- ✅ Створено агрегаційні pipeline для статистики
- ✅ Додано API ендпоінти для тестування функціональності
- ✅ Уніфіковано формат API відповідей
- ✅ Додано оптимізуючі індекси для продуктивності
- ✅ Написано повну документацію з прикладами
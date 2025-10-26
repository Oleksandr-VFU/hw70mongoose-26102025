import { UserModel } from '../models/index.mjs';
import { UserView } from '../views/index.mjs';

/**
 * MongoDB User Controller - спрощені CRUD операції
 */
export class UserController {
  
  // GET /users
  static async getAllUsers(req, res) {
    try {
      const acceptsHtml = req.headers.accept && req.headers.accept.includes('text/html');
      
      if (acceptsHtml) {
        const users = await UserModel.find({});
        res.render('users/users', { 
          title: 'Користувачі',
          users: users
        });
      } else {
        const users = await UserModel.find({});
        res.json(UserView.renderUsersList(users));
      }
    } catch (error) {
      console.error('Помилка отримання користувачів:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // GET /users/:userId
  static async getUserById(req, res) {
    try {
      const userId = req.params.userId;
      const acceptsHtml = req.headers.accept && req.headers.accept.includes('text/html');
      
      const user = await UserModel.findOne({ _id: parseInt(userId) });
      
      if (!user) {
        if (acceptsHtml) {
          return res.status(404).render('users/user', {
            title: 'Користувач не знайдений',
            userId: userId,
            userExists: false,
            user: null
          });
        } else {
          return res.status(404).json({ error: 'Користувач не знайдений' });
        }
      }
      
      if (acceptsHtml) {
        res.render('users/user', {
          title: `Користувач ${user.username}`,
          userId: userId,
          userExists: true,
          user: user
        });
      } else {
        res.json(UserView.renderUser(user));
      }
    } catch (error) {
      console.error('Помилка отримання користувача:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // POST /users
  static async createUser(req, res) {
    try {
      const userData = req.body;
      
      // Генеруємо наступний ID
      const lastUser = await UserModel.findOne({}, {}, { sort: { _id: -1 } });
      const nextId = lastUser ? lastUser._id + 1 : 1;
      
      const newUser = new UserModel({
        _id: nextId,
        ...userData
      });
      
      const savedUser = await newUser.save();
      
      if (savedUser) {
        res.status(201).json(UserView.renderCreated());
      } else {
        res.status(500).send('Помилка створення користувача');
      }
    } catch (error) {
      console.error('Помилка створення користувача:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // PUT /users/:userId
  static async updateUser(req, res) {
    try {
      const userId = req.params.userId;
      const userData = req.body;
      const updated = await UserModel.findOneAndUpdate(
        { _id: parseInt(userId) },
        userData,
        { new: true }
      );
      
      if (updated) {
        res.json(UserView.renderUpdated());
      } else {
        res.status(404).send('Користувач не знайдений');
      }
    } catch (error) {
      console.error('Помилка оновлення користувача:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // DELETE /users/:userId
  static async deleteUser(req, res) {
    try {
      const userId = req.params.userId;
      const deleted = await UserModel.findOneAndDelete({ _id: parseInt(userId) });
      
      if (deleted) {
        res.json(UserView.renderDeleted());
      } else {
        res.status(404).send('Користувач не знайдений');
      }
    } catch (error) {
      console.error('Помилка видалення користувача:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // POST /users/insertOne - додати одного користувача
  static async insertOneUser(req, res) {
    try {
      const userData = req.body;
      
      // Генеруємо наступний ID
      const lastUser = await UserModel.findOne({}, {}, { sort: { _id: -1 } });
      const nextId = lastUser ? lastUser._id + 1 : 1;
      
      const newUser = new UserModel({
        _id: nextId,
        ...userData
      });
      
      const savedUser = await newUser.save();
      
      if (savedUser) {
        res.status(201).json({
          message: 'Користувача успішно створено',
          user: savedUser
        });
      } else {
        res.status(500).json({ error: 'Помилка створення користувача' });
      }
    } catch (error) {
      console.error('Помилка insertOne користувача:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // POST /users/insertMany - додати багатьох користувачів
  static async insertManyUsers(req, res) {
    try {
      const usersData = req.body;
      
      if (!Array.isArray(usersData) || usersData.length === 0) {
        return res.status(400).json({ error: 'usersData повинно бути непорожнім масивом' });
      }

      // Генеруємо ID для кожного користувача
      const lastUser = await UserModel.findOne({}, {}, { sort: { _id: -1 } });
      let nextId = lastUser ? lastUser._id + 1 : 1;
      
      const usersToInsert = usersData.map(userData => ({
        _id: nextId++,
        ...userData
      }));
      
      const savedUsers = await UserModel.insertMany(usersToInsert);
      
      if (savedUsers) {
        res.status(201).json({
          message: `Успішно створено ${savedUsers.length} користувачів`,
          users: savedUsers
        });
      } else {
        res.status(500).json({ error: 'Помилка створення користувачів' });
      }
    } catch (error) {
      console.error('Помилка insertMany користувачів:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // PUT /users/updateOne - оновити одного користувача за фільтром
  static async updateOneUser(req, res) {
    try {
      const { filter, update } = req.body;
      const result = await UserModel.updateOne(filter, update);
      
      if (result.matchedCount > 0) {
        res.json({
          message: 'Користувача успішно оновлено',
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount
        });
      } else {
        res.status(404).json({ error: 'Користувач не знайдений' });
      }
    } catch (error) {
      console.error('Помилка updateOne користувача:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // PUT /users/updateMany - оновити багатьох користувачів за фільтром
  static async updateManyUsers(req, res) {
    try {
      const { filter, update } = req.body;
      const result = await UserModel.updateMany(filter, update);
      
      res.json({
        message: `Оновлено ${result.modifiedCount} з ${result.matchedCount} користувачів`,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      });
    } catch (error) {
      console.error('Помилка updateMany користувачів:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // PUT /users/replaceOne - замінити одного користувача повністю
  static async replaceOneUser(req, res) {
    try {
      const { filter, replacement } = req.body;
      const result = await UserModel.replaceOne(filter, replacement);
      
      if (result.matchedCount > 0) {
        res.json({
          message: 'Користувача успішно замінено',
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount
        });
      } else {
        res.status(404).json({ error: 'Користувач не знайдений' });
      }
    } catch (error) {
      console.error('Помилка replaceOne користувача:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // DELETE /users/deleteOne - видалити одного користувача за фільтром
  static async deleteOneUser(req, res) {
    try {
      const { filter } = req.body;
      const result = await UserModel.deleteOne(filter);
      
      if (result.deletedCount > 0) {
        res.json({
          message: 'Користувача успішно видалено',
          deletedCount: result.deletedCount
        });
      } else {
        res.status(404).json({ error: 'Користувач не знайдений' });
      }
    } catch (error) {
      console.error('Помилка deleteOne користувача:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // DELETE /users/deleteMany - видалити багатьох користувачів за фільтром
  static async deleteManyUsers(req, res) {
    try {
      const { filter } = req.body;
      const result = await UserModel.deleteMany(filter);
      
      if (result.deletedCount > 0) {
        res.json({
          message: `Видалено ${result.deletedCount} користувачів`,
          deletedCount: result.deletedCount
        });
      } else {
        res.status(404).json({ error: 'Користувачі не знайдені' });
      }
    } catch (error) {
      console.error('Помилка deleteMany користувачів:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // GET /users/find - розширене читання з фільтрами та проекціями
  static async findUsers(req, res) {
    try {
      const { filter = '{}', projection = '{}' } = req.query;
      
      const parsedFilter = JSON.parse(filter);
      const parsedProjection = JSON.parse(projection);
      
      const users = await UserModel.find(parsedFilter, parsedProjection);
      
      res.json({
        message: `Знайдено ${users.length} користувачів`,
        users: users
      });
    } catch (error) {
      console.error('Помилка пошуку користувачів:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // GET /users/cursor - отримання користувачів з використанням курсора
  static async getUsersWithCursor(req, res) {
    try {
      const { limit, skip } = req.query;
      const options = {
        limit: limit ? parseInt(limit) : 1000,
        skip: skip ? parseInt(skip) : 0
      };
      
      const users = await UserModel.find({})
        .skip(options.skip)
        .limit(options.limit);
      
      const totalCount = await UserModel.countDocuments({});
      const hasMore = (options.skip + options.limit) < totalCount;
      
      res.json({
        success: true,
        message: `Отримано ${users.length} користувачів за допомогою курсора`,
        data: {
          method: 'cursor',
          users: users,
          count: users.length,
          hasMore: hasMore,
          pagination: {
            skip: options.skip,
            limit: options.limit,
            total: totalCount
          }
        }
      });
    } catch (error) {
      console.error('Помилка отримання користувачів з курсором:', error);
      res.status(500).json({ 
        success: false,
        message: 'Помилка сервера при отриманні користувачів',
        data: null
      });
    }
  }

  // GET /users/statistics - отримання статистики користувачів
  static async getUsersStatistics(req, res) {
    try {
      const statistics = await UserModel.aggregate([
        {
          $group: {
            _id: null,
            totalUsers: { $sum: 1 },
            activeUsers: { 
              $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] }
            },
            usersByRole: {
              $push: "$role"
            }
          }
        },
        {
          $addFields: {
            roleStatistics: {
              $reduce: {
                input: "$usersByRole",
                initialValue: {},
                in: {
                  $mergeObjects: [
                    "$$value",
                    {
                      $arrayToObject: [
                        [{ k: "$$this", v: { $add: [{ $ifNull: [{ $getField: { field: "$$this", input: "$$value" } }, 0] }, 1] } }]
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      ]);
      
      res.json({
        success: true,
        message: 'Статистика користувачів успішно отримана',
        data: {
          method: 'aggregation',
          statistics: statistics[0] || {}
        }
      });
    } catch (error) {
      console.error('Помилка отримання статистики користувачів:', error);
      res.status(500).json({ 
        success: false,
        message: 'Помилка сервера при отриманні статистики користувачів',
        data: null
      });
    }
  }
}
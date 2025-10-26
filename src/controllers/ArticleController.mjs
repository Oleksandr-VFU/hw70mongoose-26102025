import { ArticleModel } from '../models/index.mjs';
import { ArticleView } from '../views/index.mjs';
import { getAuthorInfo } from '../utils/userUtils.mjs';

/**
 * MongoDB Article Controller - спрощені CRUD операції
 */
export class ArticleController {
  
  // GET /articles
  static async getAllArticles(req, res) {
    try {
      const acceptsHtml = req.headers.accept && req.headers.accept.includes('text/html');
      
      if (acceptsHtml) {
        const articles = await ArticleModel.find({}).sort({ createdAt: -1 });
        res.render('articles/articles.ejs', { 
          title: 'Статті',
          articles: articles
        });
      } else {
        const articles = await ArticleModel.find({}).sort({ createdAt: -1 });
        res.json(ArticleView.renderArticlesList(articles));
      }
    } catch (error) {
      console.error('Помилка отримання статей:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // GET /articles/:articleId
  static async getArticleById(req, res) {
    try {
      const articleId = req.params.articleId;
      const acceptsHtml = req.headers.accept && req.headers.accept.includes('text/html');
      
      const article = await ArticleModel.findOneAndUpdate(
        { _id: parseInt(articleId) },
        { $inc: { views: 1 } },
        { new: true }
      );
      
      if (!article) {
        if (acceptsHtml) {
          return res.status(404).render('articles/article', {
            title: 'Стаття не знайдена',
            articleId: articleId,
            articleExists: false,
            article: null
          });
        } else {
          return res.status(404).json({ error: 'Стаття не знайдена' });
        }
      }
      
      if (acceptsHtml) {
        res.render('articles/article.ejs', {
          title: article.title,
          articleId: articleId,
          articleExists: true,
          article: article
        });
      } else {
        res.json(ArticleView.renderArticle(article));
      }
    } catch (error) {
      console.error('Помилка отримання статті:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // POST /articles
  static async createArticle(req, res) {
    try {
      // Безпечне отримання даних авторизованого користувача
      const { authorId, authorName } = getAuthorInfo(req);

      // Генеруємо наступний ID
      const lastArticle = await ArticleModel.findOne({}, {}, { sort: { _id: -1 } });
      const nextId = lastArticle ? lastArticle._id + 1 : 1;

      const newArticle = new ArticleModel({
        _id: nextId,
        ...req.body,
        authorId,
        author: authorName,
        category: req.body.category || 'Загальне',
        tags: req.body.tags || []
      });
      
      const savedArticle = await newArticle.save();
      
      if (savedArticle) {
        res.status(201).json(ArticleView.renderCreated());
      } else {
        res.status(500).send('Помилка створення статті');
      }
    } catch (error) {
      console.error('Помилка створення статті:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // PUT /articles/:articleId
  static async updateArticle(req, res) {
    try {
      const articleId = req.params.articleId;
      const articleData = req.body;
      const updated = await ArticleModel.findOneAndUpdate(
        { _id: parseInt(articleId) },
        articleData,
        { new: true }
      );
      
      if (updated) {
        res.json(ArticleView.renderUpdated());
      } else {
        res.status(404).send('Стаття не знайдена');
      }
    } catch (error) {
      console.error('Помилка оновлення статті:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // DELETE /articles/:articleId
  static async deleteArticle(req, res) {
    try {
      const articleId = req.params.articleId;
      const deleted = await ArticleModel.findOneAndDelete({ _id: parseInt(articleId) });
      
      if (deleted) {
        res.json(ArticleView.renderDeleted());
      } else {
        res.status(404).send('Стаття не знайдена');
      }
    } catch (error) {
      console.error('Помилка видалення статті:', error);
      res.status(500).send('Помилка сервера');
    }
  }

  // POST /articles/insertOne - додати одну статтю
  static async insertOneArticle(req, res) {
    try {
      // Безпечне отримання даних авторизованого користувача
      const { authorId, authorName } = getAuthorInfo(req);

      // Генеруємо наступний ID
      const lastArticle = await ArticleModel.findOne({}, {}, { sort: { _id: -1 } });
      const nextId = lastArticle ? lastArticle._id + 1 : 1;

      const articleData = {
        _id: nextId,
        ...req.body,
        authorId,
        authorName
      };

      const newArticle = new ArticleModel(articleData);
      const savedArticle = await newArticle.save();
      
      if (savedArticle) {
        res.status(201).json({
          message: 'Статтю успішно створено',
          article: savedArticle
        });
      } else {
        res.status(500).json({ error: 'Помилка створення статті' });
      }
    } catch (error) {
      console.error('Помилка insertOne статті:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // POST /articles/insertMany - додати багато статей
  static async insertManyArticles(req, res) {
    try {
      // Безпечне отримання даних авторизованого користувача
      const { authorId, authorName } = getAuthorInfo(req);

      // Генеруємо ID для всіх статей
      const lastArticle = await ArticleModel.findOne({}, {}, { sort: { _id: -1 } });
      let nextId = lastArticle ? lastArticle._id + 1 : 1;

      const articlesData = req.body.map(articleData => ({
        _id: nextId++,
        ...articleData,
        authorId,
        authorName
      }));

      const savedArticles = await ArticleModel.insertMany(articlesData);
      
      if (savedArticles && savedArticles.length > 0) {
        res.status(201).json({
          message: `Успішно створено ${savedArticles.length} статей`,
          articles: savedArticles
        });
      } else {
        res.status(500).json({ error: 'Помилка створення статей' });
      }
    } catch (error) {
      console.error('Помилка insertMany статей:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // PUT /articles/updateOne - оновити одну статтю за фільтром
  static async updateOneArticle(req, res) {
    try {
      const { filter, update } = req.body;
      const result = await ArticleModel.updateOne(filter, update);
      
      if (result.matchedCount > 0) {
        res.json({
          message: 'Статтю успішно оновлено',
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount
        });
      } else {
        res.status(404).json({ error: 'Стаття не знайдена' });
      }
    } catch (error) {
      console.error('Помилка updateOne статті:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // PUT /articles/updateMany - оновити багато статей за фільтром
  static async updateManyArticles(req, res) {
    try {
      const { filter, update } = req.body;
      const result = await ArticleModel.updateMany(filter, update);
      
      res.json({
        message: `Оновлено ${result.modifiedCount} з ${result.matchedCount} статей`,
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      });
    } catch (error) {
      console.error('Помилка updateMany статей:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // PUT /articles/replaceOne - замінити одну статтю повністю
  static async replaceOneArticle(req, res) {
    try {
      const { filter, replacement } = req.body;
      
      // Безпечне отримання даних авторизованого користувача
      const { authorId, authorName } = getAuthorInfo(req);
      
      const enrichedReplacement = {
        ...replacement,
        authorId,
        authorName
      };

      const result = await ArticleModel.replaceOne(filter, enrichedReplacement);
      
      if (result.matchedCount > 0) {
        res.json({
          message: 'Статтю успішно замінено',
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount
        });
      } else {
        res.status(404).json({ error: 'Стаття не знайдена' });
      }
    } catch (error) {
      console.error('Помилка replaceOne статті:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // DELETE /articles/deleteOne - видалити одну статтю за фільтром
  static async deleteOneArticle(req, res) {
    try {
      const { filter } = req.body;
      const result = await ArticleModel.deleteOne(filter);
      
      if (result.deletedCount > 0) {
        res.json({
          message: 'Статтю успішно видалено',
          deletedCount: result.deletedCount
        });
      } else {
        res.status(404).json({ error: 'Стаття не знайдена' });
      }
    } catch (error) {
      console.error('Помилка deleteOne статті:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // DELETE /articles/deleteMany - видалити багато статей за фільтром
  static async deleteManyArticles(req, res) {
    try {
      const { filter } = req.body;
      const result = await ArticleModel.deleteMany(filter);
      
      if (result.deletedCount > 0) {
        res.json({
          message: `Видалено ${result.deletedCount} статей`,
          deletedCount: result.deletedCount
        });
      } else {
        res.status(404).json({ error: 'Статті не знайдені' });
      }
    } catch (error) {
      console.error('Помилка deleteMany статей:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // GET /articles/find - розширене читання з фільтрами та проекціями
  static async findArticles(req, res) {
    try {
      const { filter = '{}', projection = '{}' } = req.query;
      
      const parsedFilter = JSON.parse(filter);
      const parsedProjection = JSON.parse(projection);
      
      const articles = await ArticleModel.find(parsedFilter, parsedProjection);
      
      res.json({
        message: `Знайдено ${articles.length} статей`,
        articles: articles
      });
    } catch (error) {
      console.error('Помилка пошуку статей:', error);
      res.status(500).json({ error: 'Помилка сервера' });
    }
  }

  // GET /articles/cursor - отримання статей з використанням курсора
  static async getArticlesWithCursor(req, res) {
    try {
      const { limit, skip } = req.query;
      const options = {
        limit: limit ? parseInt(limit) : 1000,
        skip: skip ? parseInt(skip) : 0
      };
      
      const articles = await ArticleModel.find({})
        .skip(options.skip)
        .limit(options.limit);
      
      const totalCount = await ArticleModel.countDocuments({});
      const hasMore = (options.skip + options.limit) < totalCount;
      
      res.json({
        success: true,
        message: `Отримано ${articles.length} статей за допомогою курсора`,
        data: {
          method: 'cursor',
          articles: articles,
          count: articles.length,
          hasMore: hasMore,
          pagination: {
            skip: options.skip,
            limit: options.limit,
            total: totalCount
          }
        }
      });
    } catch (error) {
      console.error('Помилка отримання статей з курсором:', error);
      res.status(500).json({ 
        success: false,
        message: 'Помилка сервера при отриманні статей',
        data: null
      });
    }
  }

  // GET /articles/statistics - отримання статистики статей
  static async getArticlesStatistics(req, res) {
    try {
      const statistics = await ArticleModel.aggregate([
        {
          $group: {
            _id: null,
            totalArticles: { $sum: 1 },
            publishedArticles: { 
              $sum: { $cond: [{ $eq: ["$status", "published"] }, 1, 0] }
            },
            totalViews: { $sum: "$views" },
            totalLikes: { $sum: "$likes" },
            categoryCounts: {
              $push: "$category"
            },
            avgViewsPerArticle: { $avg: "$views" },
            avgLikesPerArticle: { $avg: "$likes" }
          }
        },
        {
          $addFields: {
            categoryStatistics: {
              $reduce: {
                input: "$categoryCounts",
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
        message: 'Статистика статей успішно отримана',
        data: {
          method: 'aggregation', 
          statistics: statistics[0] || {}
        }
      });
    } catch (error) {
      console.error('Помилка отримання статистики статей:', error);
      res.status(500).json({ 
        success: false,
        message: 'Помилка сервера при отриманні статистики статей',
        data: null
      });
    }
  }
}
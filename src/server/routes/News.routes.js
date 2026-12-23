import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  createNewsPost,
  db,
  deleteNewsPost,
  getNearbyNewsPosts,
  getNewsPostById,
  getNewsRadius,
  updateNewsRadius,
  updateUserLocation,
} from '../store/authStore.js';
import { newsIndex } from '../store/meiliClient.js';

export const newsRouter = Router();

newsRouter.post('/location', requireAuth, async (req, res, next) => {
  try {
    const { country, latitude, longitude } = req.body;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ message: 'إحداثيات الموقع غير صالحة' });
    }
    await updateUserLocation(req.user.id, { country, latitude, longitude });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

newsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const { title, content } = req.body;
    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({ message: 'يرجى كتابة عنوان ومحتوى الخبر' });
    }

    const post = await createNewsPost({
      title: title.trim(),
      content: content.trim(),
      authorId: req.user.id,
    });

    newsIndex
      .addDocuments([
        {
          id: String(post.queueId || Date.now()),
          title: post.title,
          content: post.content,
          authorName: req.user.name,
          country: req.user.country || 'الأردن',
          distanceKm: 0,
          createdAt: new Date().toISOString(),
        },
      ])
      .catch(() => {});

    res.status(201).json({
      message: 'تم إرسال الخبر ونشره تلقائياً عبر قاعدة البيانات',
      post,
    });
  } catch (err) {
    next(err);
  }
});

// مسار البحث الفوري (Meilisearch + MySQL)
newsRouter.get('/search', requireAuth, async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return res.json({ hits: [] });

    // 1. المحاولة عبر Meilisearch
    try {
      const searchResult = await newsIndex.search(q, { limit: 20 });
      if (Array.isArray(searchResult.hits) && searchResult.hits.length > 0) {
        return res.json({ hits: searchResult.hits });
      }
    } catch {
      // الانتقال للبحث المباشر ومزامنة الفهرس
    }

    // 2. البحث في قاعدة البيانات ومزامنة النتائج مع Meilisearch تلقائياً
    const [rows] = await db.query(
      `SELECT p.id, p.title, p.content, p.author_id AS authorId, p.created_at AS createdAt,
              u.name AS authorName, u.country AS country, 0 AS distanceKm
       FROM login_counter_db.news_posts p
       LEFT JOIN login_counter_db.users u ON p.author_id = u.id
       WHERE p.title LIKE ? OR p.content LIKE ?
       ORDER BY p.created_at DESC LIMIT 20`,
      [`%${q}%`, `%${q}%`]
    );

    if (rows.length > 0) {
      newsIndex.addDocuments(rows).catch(() => {});
    }

    res.json({ hits: rows });
  } catch (err) {
    next(err);
  }
});

newsRouter.get('/nearby', requireAuth, async (req, res, next) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'يرجى إرسال إحداثيات موقعك لعرض الأخبار القريبة' });
    }

    const radius = await getNewsRadius();
    const posts = await getNearbyNewsPosts(lat, lng, radius);

    if (posts.length > 0) {
      newsIndex.addDocuments(posts).catch(() => {});
    }

    res.json({ posts, radius });
  } catch (err) {
    next(err);
  }
});

newsRouter.get('/radius', requireAuth, async (_req, res, next) => {
  try {
    const radius = await getNewsRadius();
    res.json({ radius });
  } catch (err) {
    next(err);
  }
});

newsRouter.post('/radius', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك: للأدمن فقط' });
    }
    const radius = Number(req.body.radius);
    if (Number.isNaN(radius) || radius <= 0 || radius > 10000) {
      return res.status(400).json({ message: 'يرجى إدخال مسافة صحيحة بالكيلومتر' });
    }
    await updateNewsRadius(radius);
    res.json({ ok: true, radius });
  } catch (err) {
    next(err);
  }
});

newsRouter.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const post = await getNewsPostById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'المنشور غير موجود' });
    }

    const isOwner = post.authorId === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(403).json({ message: 'غير مصرح لك بحذف هذا المنشور' });
    }

    await deleteNewsPost(req.params.id);
    newsIndex.deleteDocument(req.params.id).catch(() => {});
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

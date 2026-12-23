import path from 'node:path';
import express from 'express';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { apiRouter } from './routes/index.js';
import { identityRouter } from './routes/identity.routes.js';
import { libraryRouter } from './routes/library.routes.js';
import { newsRouter } from './routes/News.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));
  app.use('/api/identity', identityRouter);
  app.use('/api/news', newsRouter);
  app.use('/api/library', libraryRouter);
  app.use('/api', apiRouter);
  app.use('/api', notFound);
  app.use(errorHandler);

  return app;
}

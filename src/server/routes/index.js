import { Router } from 'express';
import { requireAuth } from '../middleware/requireAuth.js';
import { authRouter } from './auth.routes.js';
import { counterRouter } from './counter.routes.js';
import { chatRouter } from './chat.routes.js';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/counter', requireAuth, counterRouter);
apiRouter.use('/chat', chatRouter);
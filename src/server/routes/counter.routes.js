import { Router } from 'express';
import {
  getCount,
  incrementCount,
  resetCount,
} from '../controllers/counter.controller.js';

export const counterRouter = Router();

counterRouter.get('/', getCount);
counterRouter.post('/increment', incrementCount);
counterRouter.post('/reset', resetCount);

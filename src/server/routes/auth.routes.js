import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { login, logout, register } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/requireAuth.js';

export const authRouter = Router();

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.resolve(process.cwd(), 'uploads')),
  filename: (_req, file, cb) => {
    cb(null, `avatar-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

authRouter.post('/register', uploadAvatar.single('avatar'), register);
authRouter.post('/login', login);
authRouter.post('/logout', requireAuth, logout);

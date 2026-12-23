import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/requireAuth.js';
import { getChatUsers, getConversation, saveChatMessage } from '../store/chatStore.js';

const chatUploadDir = path.resolve('uploads/chat');
fs.mkdirSync(chatUploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, chatUploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });

export const chatRouter = Router();

chatRouter.get('/users', requireAuth, async (req, res, next) => {
  try {
    const users = await getChatUsers(req.user.id);
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

chatRouter.get('/messages/:otherUserId', requireAuth, async (req, res, next) => {
  try {
    const messages = await getConversation(req.user.id, req.params.otherUserId);
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

chatRouter.post('/messages', requireAuth, upload.single('file'), async (req, res, next) => {
  try {
    const { receiverId, msgType = 'text', content = '', latitude, longitude } = req.body;
    if (!receiverId) {
      return res.status(400).json({ message: 'يرجى تحديد المستلم' });
    }

    const message = await saveChatMessage({
      senderId: req.user.id,
      receiverId,
      msgType,
      content,
      fileUrl: req.file ? `/uploads/chat/${req.file.filename}` : null,
      fileName: req.file ? req.file.originalname : null,
      latitude: latitude || null,
      longitude: longitude || null,
    });

    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});

import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  addLibraryFile,
  deleteLibraryFile,
  getAllLibraryFiles,
  getLibraryFileById,
} from '../store/authStore.js';

export const libraryRouter = Router();

const uploadDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniquePrefix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `${uniquePrefix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
});

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'غير مصرح لك: هذه الصلاحية للأدمن فقط' });
  }
  next();
}

libraryRouter.get('/', requireAuth, async (_req, res, next) => {
  try {
    const files = await getAllLibraryFiles();
    res.json({ files });
  } catch (err) {
    next(err);
  }
});

libraryRouter.get('/download/:id', requireAuth, async (req, res, next) => {
  try {
    const file = await getLibraryFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ message: 'الملف غير موجود' });
    }
    const filePath = path.join(uploadDir, file.storedName);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'الملف مفقود من السيرفر' });
    }
    res.download(filePath, file.originalName);
  } catch (err) {
    next(err);
  }
});

libraryRouter.post(
  '/upload',
  requireAuth,
  requireAdmin,
  upload.single('file'),
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'يرجى اختيار ملف لرفعه' });
      }
      const title = req.body?.title?.trim() || req.file.originalname;
      const description = req.body?.description?.trim() || '';
      const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');

      const savedFile = await addLibraryFile({
        title,
        description,
        originalName,
        storedName: req.file.filename,
        fileSize: req.file.size,
        uploadedBy: req.user.id,
      });

      res.status(201).json({ file: savedFile });
    } catch (err) {
      next(err);
    }
  }
);

libraryRouter.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const file = await getLibraryFileById(req.params.id);
    if (!file) {
      return res.status(404).json({ message: 'الملف غير موجود' });
    }

    const filePath = path.join(uploadDir, file.storedName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await deleteLibraryFile(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { requireAuth } from '../middleware/requireAuth.js';
import {
  fetchIdentityCard,
  fetchMedicalHistory,
  fetchUserRelatives,
  insertMedicalRecord,
  insertRelative,
  removeRelative,
  searchRegisteredPersons,
  updateIdentityCard,
} from '../store/identityStore.js';

export const identityRouter = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.resolve(process.cwd(), 'uploads')),
  filename: (_req, file, cb) => {
    cb(null, `avatar-${Date.now()}${path.extname(file.originalname)}`);
  },
});
const uploadAvatar = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

identityRouter.get('/card', requireAuth, async (req, res, next) => {
  try {
    const card = await fetchIdentityCard(req.user.id);
    res.json({ card });
  } catch (err) {
    next(err);
  }
});

identityRouter.put('/card', requireAuth, uploadAvatar.single('avatar'), async (req, res, next) => {
  try {
    const { firstName, secondName, thirdName, lastName, birthDate, gender } = req.body;
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : null;

    await updateIdentityCard(req.user.id, {
      firstName,
      secondName,
      thirdName,
      lastName,
      birthDate,
      gender,
      avatarUrl,
    });

    const updatedCard = await fetchIdentityCard(req.user.id);
    res.json({ card: updatedCard });
  } catch (err) {
    next(err);
  }
});

identityRouter.get('/medical/:nationalId', requireAuth, async (req, res, next) => {
  try {
    const records = await fetchMedicalHistory(req.params.nationalId);
    res.json({ records });
  } catch (err) {
    next(err);
  }
});

identityRouter.post('/medical', requireAuth, async (req, res, next) => {
  try {
    const { nationalId, ...record } = req.body;
    await insertMedicalRecord(nationalId, record);
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// مسار البحث عن الأقارب المسجلين في النظام بالاسم أو رقم الهوية
identityRouter.get('/search', requireAuth, async (req, res, next) => {
  try {
    const q = (req.query.q || '').trim();
    const users = await searchRegisteredPersons(q, req.user.id);
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

identityRouter.get('/relatives', requireAuth, async (req, res, next) => {
  try {
    const relatives = await fetchUserRelatives(req.user.id);
    res.json({ relatives });
  } catch (err) {
    next(err);
  }
});

identityRouter.post('/relatives', requireAuth, async (req, res, next) => {
  try {
    const { relativeNationalId, customName, phone, relation } = req.body;
    await insertRelative(req.user.id, { relativeNationalId, customName, phone, relation });
    const relatives = await fetchUserRelatives(req.user.id);
    res.status(201).json({ relatives });
  } catch (err) {
    next(err);
  }
});

identityRouter.delete('/relatives/:id', requireAuth, async (req, res, next) => {
  try {
    await removeRelative(req.params.id, req.user.id);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
identityRouter.get('/route', requireAuth, async (req, res, next) => {
  try {
    const { teamLat, teamLng, patientLat, patientLng } = req.query;
    const coords = `${teamLng},${teamLat};${patientLng},${patientLat}`;
    const query = `?overview=full&geometries=geojson&steps=true`;

    let data = null;

    // 1. المحاولة الأولى: سيرفر خرائط الأردن المحلي (Docker OSRM)
    try {
      const localUrl = ['http:/', '127.0.0.1:5000', 'route', 'v1', 'driving', `${coords}${query}`].join('/');
      const localRes = await fetch(localUrl);
      if (localRes.ok) {
        const localJson = await localRes.json();
        if (localJson.code === 'Ok' && localJson.routes?.length) {
          data = localJson;
        }
      }
    } catch {
      // الانتقال للاحتياطي عند تعذر المحلي
    }

    // 2. المحاولة الثانية: خادم OSRM العام المجاني
    if (!data) {
      const publicUrl = ['https:/', 'router.project-osrm.org', 'route', 'v1', 'driving', `${coords}${query}`].join('/');
      const publicRes = await fetch(publicUrl);
      if (publicRes.ok) {
        data = await publicRes.json();
      }
    }

    if (!data || data.code !== 'Ok' || !data.routes?.length) {
      return res.status(400).json({ message: 'تعذر حساب المسار حالياً' });
    }

    const route = data.routes[0];
    const steps = route.legs?.[0]?.steps || [];

    res.json({
      distanceKm: (route.distance / 1000).toFixed(2),
      durationMin: Math.ceil(route.duration / 60),
      geometry: route.geometry,
      steps: steps.map((s) => ({
        name: s.name || 'طريق فرعي',
        distance: Math.round(s.distance),
        modifier: s.maneuver?.modifier || '',
        type: s.maneuver?.type || '',
      })),
    });
  } catch (err) {
    next(err);
  }
});

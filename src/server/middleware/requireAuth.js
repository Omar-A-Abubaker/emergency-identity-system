import { getSessionUser, toPublicUser } from '../store/authStore.js';

function extractBearerToken(req) {
  const header = req.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

export async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  const user = await getSessionUser(token);
  if (!user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'يجب تسجيل الدخول أولاً',
    });
    return;
  }
  req.authToken = token;
  req.user = toPublicUser(user);
  next();
}

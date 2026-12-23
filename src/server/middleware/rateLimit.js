const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 20;
const buckets = new Map();

export function authRateLimit(req, res, next) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    next();
    return;
  }

  entry.count += 1;
  if (entry.count > MAX_REQUESTS) {
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'عدد المحاولات كبير، يرجى الانتظار قليلاً ثم المحاولة مرة أخرى',
    });
    return;
  }

  next();
}

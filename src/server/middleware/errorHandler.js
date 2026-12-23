import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  const rawStatus = Number(err?.status ?? err?.statusCode ?? 500);
  const status = rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;

  if (status >= 500) {
    console.error('[server error]', err?.message ?? 'Unknown error');
  }

  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : 'Request Error',
    message:
      status >= 500 && env.isProduction
        ? 'حدث خطأ غير متوقع في الخادم'
        : err?.message || 'حدث خطأ غير متوقع',
  });
}

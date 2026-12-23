import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createApp } from './src/server/app.js';
import { env } from './src/server/config/env.js';
import { getSessionUser } from './src/server/store/authStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = createApp();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// دالة لإرسال الرقم الجديد لحظياً لكل النوافذ المفتوحة لنفس المستخدم
export function broadcastUserCount(userId, count) {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.userId === userId) {
      client.send(JSON.stringify({ type: 'COUNT_UPDATE', count }));
    }
  });
}

wss.on('connection', async (ws, req) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const token = url.searchParams.get('token');
  const user = await getSessionUser(token);

  if (!user) {
    ws.close(1008, 'Unauthorized');
    return;
  }

  ws.userId = user.id;
  const count = await getUserCount(user.id);
  ws.send(JSON.stringify({ type: 'COUNT_UPDATE', count }));
});

async function startServer() {
  if (!env.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(indexHtml);
    });
  }

  server.listen(env.port, '0.0.0.0', () => {
    console.log(`Express & WebSocket running on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

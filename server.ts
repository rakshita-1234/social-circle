import express from 'express';
import { createServer as createHTTPServer } from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { createApp } from './server/app.js';
import { connectDB } from './server/db.js';
import { setupSocketIO } from './server/socket.js';

dotenv.config();

async function startServer() {
  const app = createApp();
  const server = createHTTPServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  // Initialize DB
  await connectDB();

  // Initialize Socket.IO (for local dev and persistent Node hosts)
  setupSocketIO(server);

  // Serve Frontend
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log("Vite Development Middleware loaded successfully.");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log("Serving production static assets from /dist.");
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`===================================================`);
    console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`🔗 Access locally at: http://localhost:${PORT} (http://0.0.0.0:${PORT})`);
    console.log(`===================================================`);
  });
}

startServer().catch((err) => {
  console.error("Critical server boot error:", err);
  process.exit(1);
});

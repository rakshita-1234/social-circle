import express from 'express';
import { createServer as createHTTPServer } from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import cors from 'cors';
import { connectDB } from './server/db';
import { setupSocketIO } from './server/socket';

// Import Route modules
import authRoutes from './server/routes/authRoutes';
import userRoutes from './server/routes/userRoutes';
import postRoutes from './server/routes/postRoutes';
import commentRoutes from './server/routes/commentRoutes';
import storyRoutes from './server/routes/storyRoutes';
import messageRoutes from './server/routes/messageRoutes';
import notificationRoutes from './server/routes/notificationRoutes';
import searchRoutes from './server/routes/searchRoutes';
import reelRoutes from './server/routes/reelRoutes';
import callRoutes from './server/routes/callRoutes';
import groupRoutes from './server/routes/groupRoutes';
import eventRoutes from './server/routes/eventRoutes';
import marketplaceRoutes from './server/routes/marketplaceRoutes';
import creatorRoutes from './server/routes/creatorRoutes';
import featureRoutes from './server/routes/featureRoutes';

async function startServer() {
  const app = express();
  const server = createHTTPServer(app);
  const PORT = 3000;

  // Initialize DB
  await connectDB();

  // Initialize Socket.IO
  setupSocketIO(server);

  // Middlewares
  app.use(cors());
  app.use(express.json({ limit: '12mb' })); // Support rich base64 image transfers
  app.use(express.urlencoded({ extended: true, limit: '12mb' }));

  // API Endpoints
  app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/posts', postRoutes);
  app.use('/api/comments', commentRoutes);
  app.use('/api/stories', storyRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/search', searchRoutes);
  app.use('/api/reels', reelRoutes);
  app.use('/api/calls', callRoutes);
  app.use('/api/groups', groupRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/marketplace', marketplaceRoutes);
  app.use('/api/creator', creatorRoutes);
  app.use('/api', featureRoutes);

  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled Server Error:', err);
    res.status(500).json({ error: 'Internal Server Error. Please try again later.' });
  });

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
    console.log(`🔗 Access locally at: http://0.0.0.0:${PORT}`);
    console.log(`===================================================`);
  });
}

startServer().catch((err) => {
  console.error("Critical server boot error:", err);
  process.exit(1);
});

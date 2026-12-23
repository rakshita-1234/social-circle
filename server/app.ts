import express from 'express';
import cors from 'cors';
import { connectDB, isConnectedToMongo, localDb } from './db.js';

// Import Route modules
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import storyRoutes from './routes/storyRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import reelRoutes from './routes/reelRoutes.js';
import callRoutes from './routes/callRoutes.js';
import groupRoutes from './routes/groupRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import marketplaceRoutes from './routes/marketplaceRoutes.js';
import creatorRoutes from './routes/creatorRoutes.js';
import featureRoutes from './routes/featureRoutes.js';

export function getAllowedOrigins(): string[] | null {
  const raw = process.env.CORS_ORIGIN;
  if (!raw || raw.trim() === '' || raw.trim() === '*') {
    return null;
  }
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function createApp() {
  const app = express();

  // Respect reverse proxy headers (Vercel, Render, Railway, etc.) for req.protocol / req.ip
  app.set('trust proxy', 1);

  // Middlewares
  const allowedOrigins = getAllowedOrigins();
  app.use(
    cors(
      allowedOrigins
        ? {
            origin: (origin, callback) => {
              if (!origin || allowedOrigins.includes(origin)) {
                callback(null, true);
              } else {
                callback(new Error(`Origin ${origin} not allowed by CORS`));
              }
            },
            credentials: true,
          }
        : undefined
    )
  );
  app.use(express.json({ limit: '12mb' })); // Support rich base64 image transfers
  app.use(express.urlencoded({ extended: true, limit: '12mb' }));

  // Ensure DB is initialized lazily (essential for Vercel serverless cold starts)
  app.use('/api', async (req, res, next) => {
    try {
      await connectDB();
      next();
    } catch (err) {
      next(err);
    }
  });

  // In serverless runtimes (Vercel), ensure pending MongoDB syncs flush before returning the response
  app.use('/api', (req, res, next) => {
    if (!process.env.VERCEL) {
      return next();
    }
    const originalJson = res.json.bind(res);
    res.json = ((body: any) => {
      localDb
        .flushPendingSync()
        .catch((err) => console.error('Failed to flush MongoDB sync before response:', err))
        .finally(() => {
          if (!res.headersSent) {
            originalJson(body);
          }
        });
      return res;
    }) as typeof res.json;
    next();
  });

  // API Endpoints
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'healthy',
      database: isConnectedToMongo ? 'mongodb' : 'local',
      realtime: !process.env.VERCEL,
      timestamp: new Date().toISOString(),
    });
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
    if (err?.type === 'entity.too.large') {
      res.status(413).json({ error: 'Payload too large. Please upload a smaller image or use an external media URL.' });
      return;
    }
    console.error('Unhandled Server Error:', err);
    res.status(500).json({ error: 'Internal Server Error. Please try again later.' });
  });

  return app;
}

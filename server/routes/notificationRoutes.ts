import { Router } from 'express';
import { getNotifications, markRead, markAllRead, getRecentActivity } from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, getNotifications);
router.get('/activity', requireAuth, getRecentActivity);
router.post('/read-all', requireAuth, markAllRead);
router.post('/:notificationId/read', requireAuth, markRead);

export default router;

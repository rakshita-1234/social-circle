import { Router } from 'express';
import { getNotifications, markRead, markAllRead } from '../controllers/notificationController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.get('/', requireAuth, getNotifications);
router.post('/read-all', requireAuth, markAllRead);
router.post('/:notificationId/read', requireAuth, markRead);

export default router;

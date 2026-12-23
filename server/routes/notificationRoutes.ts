import { Router } from 'express';
import { getNotifications, markRead, markAllRead } from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, getNotifications);
router.post('/read-all', requireAuth, markAllRead);
router.post('/:notificationId/read', requireAuth, markRead);

export default router;

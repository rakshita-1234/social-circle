import { Router } from 'express';
import { 
  getDirectMessages, 
  sendMessage, 
  markAsSeen, 
  getActiveChats,
  editMessage,
  deleteMessage
} from '../controllers/messageController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/chats', requireAuth, getActiveChats);
router.get('/conversations', requireAuth, getActiveChats);
router.get('/chat/:otherUserId', requireAuth, getDirectMessages);
router.post('/send', requireAuth, sendMessage);
router.post('/seen/:senderId', requireAuth, markAsSeen);
router.put('/message/:messageId', requireAuth, editMessage);
router.delete('/message/:messageId', requireAuth, deleteMessage);

export default router;

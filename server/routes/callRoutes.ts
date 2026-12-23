import { Router } from 'express';
import { 
  getCallHistory, 
  deleteCallHistoryEntry, 
  clearCallHistory, 
  logCallHistory,
  getCallDetails,
  createCallSession,
  getCallSessions,
  joinCallSession,
  leaveCallSession
} from '../controllers/callController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/history', requireAuth, getCallHistory);
router.post('/log', requireAuth, logCallHistory);
router.get('/details/:id', requireAuth, getCallDetails);
router.delete('/history/:id', requireAuth, deleteCallHistoryEntry);
router.delete('/clear', requireAuth, clearCallHistory);

// Active Call Session / Group Calling Routes
router.post('/sessions', requireAuth, createCallSession);
router.get('/sessions', requireAuth, getCallSessions);
router.post('/sessions/join/:id', requireAuth, joinCallSession);
router.post('/sessions/leave/:id', requireAuth, leaveCallSession);

export default router;

import { Router } from 'express';
import { 
  getReels, 
  uploadReel, 
  editReel, 
  deleteReel, 
  toggleLikeReel, 
  commentReel, 
  toggleSaveReel,
  viewReel
} from '../controllers/reelController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, getReels);
router.post('/', requireAuth, uploadReel);
router.patch('/:reelId', requireAuth, editReel);
router.put('/:reelId', requireAuth, editReel);
router.delete('/:reelId', requireAuth, deleteReel);
router.post('/:reelId/like', requireAuth, toggleLikeReel);
router.post('/:reelId/comment', requireAuth, commentReel);
router.post('/:reelId/save', requireAuth, toggleSaveReel);
router.post('/:reelId/view', requireAuth, viewReel);

export default router;

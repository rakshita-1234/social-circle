import { Router } from 'express';
import { addComment, deleteComment, getPostComments } from '../controllers/commentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/post/:postId', requireAuth, getPostComments);
router.post('/post/:postId', requireAuth, addComment);
router.get('/:postId', requireAuth, getPostComments);
router.post('/', requireAuth, addComment);
router.delete('/:commentId', requireAuth, deleteComment);

export default router;

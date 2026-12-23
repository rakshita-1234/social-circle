import { Router } from 'express';
import { 
  createPost, 
  editPost, 
  deletePost, 
  getFeed, 
  getUserPosts, 
  toggleLike, 
  searchPosts,
  getPosts,
  getPostById,
  toggleSavePost,
  getSavedPosts
} from '../controllers/postController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, getPosts);
router.get('/feed', requireAuth, getFeed);
router.get('/saved', requireAuth, getSavedPosts);
router.get('/search', requireAuth, searchPosts);
router.get('/user/:userId', requireAuth, getUserPosts);
router.get('/:postId', requireAuth, getPostById);
router.post('/', requireAuth, createPost);
router.patch('/:postId', requireAuth, editPost);
router.put('/:postId', requireAuth, editPost);
router.delete('/:postId', requireAuth, deletePost);
router.post('/:postId/like', requireAuth, toggleLike);
router.post('/:postId/save', requireAuth, toggleSavePost);

export default router;

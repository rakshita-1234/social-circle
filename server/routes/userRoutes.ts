import { Router } from 'express';
import { 
  getUserProfile, 
  searchUsers, 
  toggleFollow, 
  getFollowersList, 
  getFollowingList,
  updateProfile,
  changePassword,
  updatePrivacy,
  updateNotifications,
  updateTheme,
  deleteAccount
} from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/search', requireAuth, searchUsers);
router.get('/profile/:usernameOrId', requireAuth, getUserProfile);
router.patch('/profile/update', requireAuth, updateProfile);
router.post('/follow/:targetUserId', requireAuth, toggleFollow);
router.get('/:userId/followers', requireAuth, getFollowersList);
router.get('/:userId/following', requireAuth, getFollowingList);

// Settings
router.put('/change-password', requireAuth, changePassword);
router.put('/privacy', requireAuth, updatePrivacy);
router.put('/notifications', requireAuth, updateNotifications);
router.put('/theme', requireAuth, updateTheme);
router.delete('/delete-account', requireAuth, deleteAccount);

export default router;

import { Router } from 'express';
import { register, login, editProfile, getCurrentUser, forgotPassword, resetPassword, verifyResetToken } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getCurrentUser);
router.patch('/profile', requireAuth, editProfile);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.get('/reset-password/:token', verifyResetToken);

export default router;

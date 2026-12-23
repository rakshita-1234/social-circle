import { Router } from 'express';
import { globalSearch, getExploreData } from '../controllers/searchController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', requireAuth, globalSearch);
router.get('/explore', requireAuth, getExploreData);

export default router;

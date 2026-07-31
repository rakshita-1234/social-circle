import { Router } from 'express';
import { globalSearch, getExploreData } from '../controllers/searchController';
import { requireAuth } from '../middleware/authMiddleware';

const router = Router();

router.get('/', requireAuth, globalSearch);
router.get('/explore', requireAuth, getExploreData);

export default router;

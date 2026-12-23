import { Router } from 'express';
import { createStory, getActiveStories, markStoryAsSeen, deleteStory } from '../controllers/storyController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/active', requireAuth, getActiveStories);
router.post('/', requireAuth, createStory);
router.post('/:storyId/seen', requireAuth, markStoryAsSeen);
router.delete('/:storyId', requireAuth, deleteStory);

export default router;

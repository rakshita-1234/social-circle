import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  createEvent,
  getEvents,
  getEventById,
  handleRsvp,
  inviteToEvent,
  uploadToGallery,
  sendEventChatMessage
} from '../controllers/eventController.js';

const router = express.Router();

router.use(requireAuth);

router.post('/', createEvent);
router.get('/', getEvents);
router.get('/:id', getEventById);
router.post('/:id/rsvp', handleRsvp);
router.post('/:id/invite', inviteToEvent);
router.post('/:id/gallery', uploadToGallery);
router.post('/:id/chat', sendEventChatMessage);

export default router;

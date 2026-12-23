import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  createLiveStream,
  getLiveStreams,
  getLiveStreamById,
  endLiveStream,
  inviteGuestToLive,
  addLiveComment,
  getLiveComments,
  pinComment,
  reportLiveStream,
  getLiveHistory,
  createAudioRoom,
  getAudioRooms,
  getAudioRoomById,
  endAudioRoom,
  joinAudioRoom,
  leaveAudioRoom,
  raiseHand,
  inviteSpeaker,
  removeSpeaker,
  muteSpeaker,
  addRoomComment,
  addRoomReaction,
  getRoomHistory,
  getCreatorAnalytics,
  getCreatorProfile,
  createCreatorProfile,
  toggleVerifyCreator,
  submitDonation,
  subscribeToCreator,
  getEarnings,
  getMediaLibrary,
  uploadMedia,
  deleteMedia,
  replaceMedia,
  optimizeMedia
} from '../controllers/creatorController.js';

const router = Router();

// Live Stream Routes
router.post('/streams', requireAuth, createLiveStream);
router.get('/streams', requireAuth, getLiveStreams);
router.get('/streams/history', requireAuth, getLiveHistory);
router.get('/streams/:id', requireAuth, getLiveStreamById);
router.post('/streams/:id/end', requireAuth, endLiveStream);
router.post('/streams/:id/invite', requireAuth, inviteGuestToLive);
router.post('/streams/:id/comments', requireAuth, addLiveComment);
router.get('/streams/:id/comments', requireAuth, getLiveComments);
router.post('/streams/:id/pin', requireAuth, pinComment);
router.post('/streams/:id/report', requireAuth, reportLiveStream);

// Audio Room Routes
router.post('/rooms', requireAuth, createAudioRoom);
router.get('/rooms', requireAuth, getAudioRooms);
router.get('/rooms/history', requireAuth, getRoomHistory);
router.get('/rooms/:id', requireAuth, getAudioRoomById);
router.post('/rooms/:id/end', requireAuth, endAudioRoom);
router.post('/rooms/:id/join', requireAuth, joinAudioRoom);
router.post('/rooms/:id/leave', requireAuth, leaveAudioRoom);
router.post('/rooms/:id/raise-hand', requireAuth, raiseHand);
router.post('/rooms/:id/invite-speaker', requireAuth, inviteSpeaker);
router.post('/rooms/:id/remove-speaker', requireAuth, removeSpeaker);
router.post('/rooms/:id/mute-speaker', requireAuth, muteSpeaker);
router.post('/rooms/:id/comments', requireAuth, addRoomComment);
router.post('/rooms/:id/reactions', requireAuth, addRoomReaction);

// Creator Studio Analytics
router.get('/analytics', requireAuth, getCreatorAnalytics);

// Creator Profile & Monetization
router.get('/profile/:userId', requireAuth, getCreatorProfile);
router.post('/profile', requireAuth, createCreatorProfile);
router.post('/verify', requireAuth, toggleVerifyCreator);
router.post('/donate', requireAuth, submitDonation);
router.post('/subscribe', requireAuth, subscribeToCreator);
router.get('/earnings', requireAuth, getEarnings);

// Media Library
router.get('/media', requireAuth, getMediaLibrary);
router.post('/media', requireAuth, uploadMedia);
router.delete('/media/:mediaId', requireAuth, deleteMedia);
router.put('/media/:mediaId/replace', requireAuth, replaceMedia);
router.post('/media/:mediaId/optimize', requireAuth, optimizeMedia);

export default router;

import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  getBusinessProfile,
  updateBusinessProfile,
  switchAccountType,
  createCampaign,
  getCampaigns,
  interactWithAd,
  getSponsoredContent,
  getCollections,
  createCollection,
  renameCollection,
  deleteCollection,
  saveToCollection,
  requestVerification,
  getVerificationStatus,
  adminGetVerificationRequests,
  adminUpdateVerification,
  getProfessionalAnalytics,
  updatePrivacySettings,
  getRecommendations
} from '../controllers/featureController.js';

const router = Router();

// Business Accounts
router.get('/business/profile', requireAuth, getBusinessProfile);
router.patch('/business/profile', requireAuth, updateBusinessProfile);
router.post('/business/switch', requireAuth, switchAccountType);

// Sponsored Posts & Ads
router.get('/ads/campaigns', requireAuth, getCampaigns);
router.post('/ads/campaigns', requireAuth, createCampaign);
router.post('/ads/interact', requireAuth, interactWithAd);
router.get('/ads/sponsored', requireAuth, getSponsoredContent);

// Bookmark Collections
router.get('/collections', requireAuth, getCollections);
router.post('/collections', requireAuth, createCollection);
router.patch('/collections/:id', requireAuth, renameCollection);
router.delete('/collections/:id', requireAuth, deleteCollection);
router.post('/collections/save', requireAuth, saveToCollection);

// Verification Requests
router.post('/verification/request', requireAuth, requestVerification);
router.get('/verification/status', requireAuth, getVerificationStatus);
router.get('/verification/admin/requests', requireAuth, adminGetVerificationRequests);
router.post('/verification/admin/update', requireAuth, adminUpdateVerification);

// Professional Analytics
router.get('/analytics', requireAuth, getProfessionalAnalytics);

// Advanced Privacy
router.patch('/privacy/settings', requireAuth, updatePrivacySettings);

// Recommendations Engine
router.get('/recommendations', requireAuth, getRecommendations);

export default router;

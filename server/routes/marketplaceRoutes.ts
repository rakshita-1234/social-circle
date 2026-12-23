import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  createListing,
  getListings,
  getListingById,
  toggleSaveListing,
  contactSeller
} from '../controllers/marketplaceController.js';

const router = express.Router();

router.use(requireAuth);

router.post('/', createListing);
router.get('/', getListings);
router.get('/:id', getListingById);
router.post('/:id/save', toggleSaveListing);
router.post('/:id/contact', contactSeller);

export default router;

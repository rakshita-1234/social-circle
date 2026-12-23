import express from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';
import {
  createGroup,
  getGroups,
  getGroupById,
  updateGroup,
  deleteGroup,
  joinGroup,
  leaveGroup,
  inviteMember,
  handleJoinRequest,
  updateMemberRole,
  createGroupPost,
  likeGroupPost,
  commentGroupPost
} from '../controllers/groupController.js';

const router = express.Router();

router.use(requireAuth);

router.post('/', createGroup);
router.get('/', getGroups);
router.get('/:id', getGroupById);
router.put('/:id', updateGroup);
router.delete('/:id', deleteGroup);

router.post('/:id/join', joinGroup);
router.post('/:id/leave', leaveGroup);
router.post('/:id/invite', inviteMember);
router.post('/:id/requests', handleJoinRequest);
router.post('/:id/roles', updateMemberRole);

router.post('/:id/posts', createGroupPost);
router.post('/:id/posts/:postId/like', likeGroupPost);
router.post('/:id/posts/:postId/comment', commentGroupPost);

export default router;

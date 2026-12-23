import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { localDb, isConnectedToMongo } from '../db.js';
import Group from '../models/Group.js';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 15);

export const createGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { name, description, coverUrl, avatarUrl, privacy, rules } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Group name is required' });
      return;
    }

    const creator = req.user!;
    const newGroupData = {
      id: generateId(),
      name,
      description: description || '',
      coverUrl: coverUrl || 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
      avatarUrl: avatarUrl || 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=150&q=80',
      privacy: privacy || 'public',
      rules: rules || [],
      admins: [creator.id],
      moderators: [],
      members: [{ userId: creator.id, role: 'admin', joinedAt: new Date().toISOString() }],
      joinRequests: [],
      invites: [],
      posts: [],
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbGroup = new Group(newGroupData);
      await dbGroup.save();
      newGroupData.id = dbGroup._id.toString();
    }

    localDb.groups.push(newGroupData);
    localDb.save();

    res.status(201).json({ message: 'Group created successfully', group: newGroupData });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create group' });
  }
};

export const getGroups = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Return all groups with search filter if specified
    const { search } = req.query;
    let list = [...localDb.groups];

    if (search) {
      const term = String(search).toLowerCase();
      list = list.filter(g => g.name.toLowerCase().includes(term) || g.description.toLowerCase().includes(term));
    }

    res.json({ groups: list });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve groups' });
  }
};

export const getGroupById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const group = localDb.groups.find(g => g.id === id);
    if (!group) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    res.json({ group });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to fetch group' });
  }
};

export const updateGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, coverUrl, avatarUrl, privacy, rules } = req.body;
    const currentUser = req.user!;

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    if (!group.admins.includes(currentUser.id)) {
      res.status(403).json({ error: 'Unauthorized. Admins only.' });
      return;
    }

    if (name) group.name = name;
    if (description !== undefined) group.description = description;
    if (coverUrl) group.coverUrl = coverUrl;
    if (avatarUrl) group.avatarUrl = avatarUrl;
    if (privacy) group.privacy = privacy;
    if (rules) group.rules = rules;

    if (isConnectedToMongo) {
      await Group.updateOne({ id }, { $set: { name: group.name, description: group.description, coverUrl: group.coverUrl, avatarUrl: group.avatarUrl, privacy: group.privacy, rules: group.rules } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.json({ message: 'Group updated successfully', group });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update group' });
  }
};

export const deleteGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    if (!group.admins.includes(currentUser.id)) {
      res.status(403).json({ error: 'Unauthorized. Admins only.' });
      return;
    }

    if (isConnectedToMongo) {
      await Group.deleteOne({ id });
    }

    localDb.groups.splice(groupIndex, 1);
    localDb.save();

    res.json({ message: 'Group deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to delete group' });
  }
};

export const joinGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    const isMember = group.members.some((m: any) => m.userId === currentUser.id);
    if (isMember) {
      res.status(400).json({ error: 'Already a member of this group' });
      return;
    }

    if (group.privacy === 'private') {
      // Check if already requested
      const alreadyRequested = group.joinRequests.some((r: any) => r.userId === currentUser.id);
      if (alreadyRequested) {
        res.status(400).json({ error: 'Join request already pending approval' });
        return;
      }

      // Add to joinRequests
      const request = { userId: currentUser.id, requestedAt: new Date().toISOString() };
      group.joinRequests.push(request);

      if (isConnectedToMongo) {
        await Group.updateOne({ id }, { $push: { joinRequests: request } });
      }

      localDb.groups[groupIndex] = group;
      localDb.save();

      res.json({ message: 'Request to join private group submitted successfully', group });
    } else {
      // Public group: join immediately
      const newMember = { userId: currentUser.id, role: 'member' as const, joinedAt: new Date().toISOString() };
      group.members.push(newMember);

      if (isConnectedToMongo) {
        await Group.updateOne({ id }, { $push: { members: newMember } });
      }

      localDb.groups[groupIndex] = group;
      localDb.save();

      res.json({ message: 'Joined public group successfully', group });
    }
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to join group' });
  }
};

export const leaveGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    const isMemberIndex = group.members.findIndex((m: any) => m.userId === currentUser.id);
    if (isMemberIndex === -1) {
      res.status(400).json({ error: 'Not a member of this group' });
      return;
    }

    // Admins cannot leave if they are the only admin
    if (group.admins.includes(currentUser.id) && group.admins.length === 1) {
      res.status(400).json({ error: 'Assign another admin before leaving the group' });
      return;
    }

    group.members.splice(isMemberIndex, 1);
    group.admins = group.admins.filter((uid: string) => uid !== currentUser.id);
    group.moderators = group.moderators.filter((uid: string) => uid !== currentUser.id);

    if (isConnectedToMongo) {
      await Group.updateOne({ id }, { $set: { members: group.members, admins: group.admins, moderators: group.moderators } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.json({ message: 'Left group successfully', group });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to leave group' });
  }
};

export const inviteMember = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId } = req.body;
    const currentUser = req.user!;

    if (!userId) {
      res.status(400).json({ error: 'Target user ID is required' });
      return;
    }

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    // Check if user is already a member
    if (group.members.some((m: any) => m.userId === userId)) {
      res.status(400).json({ error: 'User is already a member of this group' });
      return;
    }

    // Check if already invited
    if (group.invites.some((i: any) => i.userId === userId)) {
      res.status(400).json({ error: 'User has already been invited' });
      return;
    }

    const invite = { userId, invitedBy: currentUser.id, invitedAt: new Date().toISOString() };
    group.invites.push(invite);

    if (isConnectedToMongo) {
      await Group.updateOne({ id }, { $push: { invites: invite } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.json({ message: 'Invitation sent successfully', group });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to invite member' });
  }
};

export const handleJoinRequest = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId, action } = req.body; // action: 'approve' or 'reject'
    const currentUser = req.user!;

    if (!userId || !action) {
      res.status(400).json({ error: 'User ID and action are required' });
      return;
    }

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    const isAuthorized = group.admins.includes(currentUser.id) || group.moderators.includes(currentUser.id);
    if (!isAuthorized) {
      res.status(403).json({ error: 'Unauthorized. Group admins and moderators only.' });
      return;
    }

    const requestIndex = group.joinRequests.findIndex((r: any) => r.userId === userId);
    if (requestIndex === -1) {
      res.status(404).json({ error: 'Join request not found' });
      return;
    }

    group.joinRequests.splice(requestIndex, 1);

    if (action === 'approve') {
      group.members.push({ userId, role: 'member', joinedAt: new Date().toISOString() });
    }

    if (isConnectedToMongo) {
      await Group.updateOne({ id }, { $set: { joinRequests: group.joinRequests, members: group.members } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.json({ message: `Request successfully ${action}d`, group });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to process request' });
  }
};

export const updateMemberRole = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId, role } = req.body; // role: 'admin', 'moderator', 'member'
    const currentUser = req.user!;

    if (!userId || !role) {
      res.status(400).json({ error: 'userId and role are required' });
      return;
    }

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    if (!group.admins.includes(currentUser.id)) {
      res.status(403).json({ error: 'Unauthorized. Group admins only.' });
      return;
    }

    const member = group.members.find((m: any) => m.userId === userId);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }

    member.role = role;

    // Synchronize role filters
    group.admins = group.members.filter((m: any) => m.role === 'admin').map((m: any) => m.userId);
    group.moderators = group.members.filter((m: any) => m.role === 'moderator').map((m: any) => m.userId);

    if (isConnectedToMongo) {
      await Group.updateOne({ id }, { $set: { members: group.members, admins: group.admins, moderators: group.moderators } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.json({ message: 'Role updated successfully', group });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to update member role' });
  }
};

export const createGroupPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { content, images } = req.body;
    const currentUser = req.user!;

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    const isMember = group.members.some((m: any) => m.userId === currentUser.id);
    if (!isMember) {
      res.status(403).json({ error: 'Must be a member to create group posts' });
      return;
    }

    const newPost = {
      id: generateId(),
      userId: currentUser.id,
      username: currentUser.username,
      userAvatar: currentUser.avatarUrl,
      content: content || '',
      images: images || [],
      likes: [],
      comments: [],
      createdAt: new Date().toISOString()
    };

    group.posts.unshift(newPost);

    if (isConnectedToMongo) {
      await Group.updateOne({ id }, { $push: { posts: { $each: [newPost], $position: 0 } } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.status(201).json({ message: 'Group post created successfully', post: newPost });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to post in group' });
  }
};

export const likeGroupPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id, postId } = req.params;
    const currentUser = req.user!;

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    const post = group.posts.find((p: any) => p.id === postId);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const likedIndex = post.likes.indexOf(currentUser.id);
    if (likedIndex > -1) {
      post.likes.splice(likedIndex, 1);
    } else {
      post.likes.push(currentUser.id);
    }

    if (isConnectedToMongo) {
      await Group.updateOne({ id, 'posts.id': postId }, { $set: { 'posts.$.likes': post.likes } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.json({ message: 'Like status toggled', likes: post.likes });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to like group post' });
  }
};

export const commentGroupPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id, postId } = req.params;
    const { content } = req.body;
    const currentUser = req.user!;

    if (!content) {
      res.status(400).json({ error: 'Comment content is required' });
      return;
    }

    const groupIndex = localDb.groups.findIndex(g => g.id === id);
    if (groupIndex === -1) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }

    const group = localDb.groups[groupIndex];
    const post = group.posts.find((p: any) => p.id === postId);
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    const newComment = {
      id: generateId(),
      userId: currentUser.id,
      username: currentUser.username,
      userAvatar: currentUser.avatarUrl,
      content,
      createdAt: new Date().toISOString()
    };

    post.comments.push(newComment);

    if (isConnectedToMongo) {
      await Group.updateOne({ id, 'posts.id': postId }, { $set: { 'posts.$.comments': post.comments } });
    }

    localDb.groups[groupIndex] = group;
    localDb.save();

    res.status(201).json({ message: 'Comment posted', comment: newComment });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to comment on group post' });
  }
};

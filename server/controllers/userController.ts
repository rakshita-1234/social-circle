import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { localDb, UserDoc, NotificationDoc } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { emitActivity } from '../socket.js';

export const getUserProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { usernameOrId } = req.params;
    if (!usernameOrId) return res.status(400).json({ error: 'Username or user ID is required.' });

    // Look up by ID or Username
    const user = localDb.users.find(
      u => u.id === usernameOrId || u.username.toLowerCase() === usernameOrId.toLowerCase()
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const { passwordHash: _, ...userSafe } = user;
    return res.status(200).json({ user: userSafe });
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ error: 'Internal server error fetching profile.' });
  }
};

export const searchUsers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const query = (req.query.q || '').toString().trim().toLowerCase();
    if (!query) {
      // Return a few suggested users
      const suggestions = localDb.users
        .filter(u => u.id !== req.user?.id)
        .slice(0, 5)
        .map(({ passwordHash: _, ...userSafe }) => userSafe);
      return res.status(200).json({ users: suggestions });
    }

    const filtered = localDb.users
      .filter(u => 
        u.id !== req.user?.id && 
        (u.username.toLowerCase().includes(query) || u.name.toLowerCase().includes(query))
      )
      .map(({ passwordHash: _, ...userSafe }) => userSafe);

    return res.status(200).json({ users: filtered });
  } catch (err) {
    console.error('Search users error:', err);
    return res.status(500).json({ error: 'Internal server error searching users.' });
  }
};

export const toggleFollow = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const currentUser = req.user;
    if (!currentUser) return res.status(401).json({ error: 'Unauthorized' });

    const { targetUserId } = req.params;
    if (targetUserId === currentUser.id) {
      return res.status(400).json({ error: 'You cannot follow yourself.' });
    }

    const targetUser = localDb.users.find(u => u.id === targetUserId);
    const selfUser = localDb.users.find(u => u.id === currentUser.id);

    if (!targetUser || !selfUser) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Initialize lists if undefined
    if (!targetUser.followers) targetUser.followers = [];
    if (!selfUser.following) selfUser.following = [];

    const isFollowing = selfUser.following.includes(targetUserId);

    if (isFollowing) {
      // Unfollow
      selfUser.following = selfUser.following.filter(id => id !== targetUserId);
      targetUser.followers = targetUser.followers.filter(id => id !== selfUser.id);
    } else {
      // Follow
      selfUser.following.push(targetUserId);
      targetUser.followers.push(selfUser.id);

      // Create notification
      const notification: NotificationDoc = {
        id: 'not_' + Math.random().toString(36).substr(2, 9),
        receiverId: targetUserId,
        senderId: selfUser.id,
        senderUsername: selfUser.username,
        senderAvatar: selfUser.avatarUrl,
        type: 'follow',
        isRead: false,
        createdAt: new Date().toISOString()
      };
      
      localDb.notifications.push(notification);
      emitActivity('notification_new', notification, targetUserId);
    }

    localDb.save();

    emitActivity('activity_update', {
      type: 'follow_toggled',
      actorId: selfUser.id,
      targetUserId,
      isFollowing: !isFollowing,
      followersCount: targetUser.followers.length,
      followingCount: selfUser.following.length
    });

    return res.status(200).json({
      message: isFollowing ? 'Successfully unfollowed user.' : 'Successfully followed user.',
      isFollowing: !isFollowing,
      followersCount: targetUser.followers.length,
      followingCount: selfUser.following.length
    });
  } catch (err) {
    console.error('Follow toggle error:', err);
    return res.status(500).json({ error: 'Internal server error toggling follow status.' });
  }
};

export const getFollowersList = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const user = localDb.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const followers = localDb.users
      .filter(u => (user.followers || []).includes(u.id))
      .map(({ passwordHash: _, ...uSafe }) => uSafe);

    return res.status(200).json({ users: followers });
  } catch (err) {
    console.error('Get followers error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const getFollowingList = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const user = localDb.users.find(u => u.id === userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const following = localDb.users
      .filter(u => (user.following || []).includes(u.id))
      .map(({ passwordHash: _, ...uSafe }) => uSafe);

    return res.status(200).json({ users: following });
  } catch (err) {
    console.error('Get following error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { name, bio, avatarUrl, coverUrl, website, location } = req.body;

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    if (name && name.trim()) dbUser.name = name.trim();
    if (bio !== undefined) dbUser.bio = bio.trim();
    if (avatarUrl) dbUser.avatarUrl = avatarUrl;
    if (coverUrl) dbUser.coverUrl = coverUrl;
    if (website !== undefined) dbUser.website = website.trim();
    if (location !== undefined) dbUser.location = location.trim();

    localDb.save();

    const { passwordHash: _, ...userSafe } = dbUser;
    emitActivity('activity_update', { type: 'profile_updated', user: userSafe });

    return res.status(200).json({ 
      message: 'Profile updated successfully!', 
      user: userSafe 
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Internal server error updating profile.' });
  }
};

export const changePassword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Both current password and new password are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long.' });
    }

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    const isMatch = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect current password.' });
    }

    dbUser.passwordHash = await bcrypt.hash(newPassword, 10);
    localDb.save();

    return res.status(200).json({ message: 'Password changed successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Internal server error changing password.' });
  }
};

export const updatePrivacy = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { isPrivate } = req.body;
    if (isPrivate === undefined) {
      return res.status(400).json({ error: 'isPrivate field is required.' });
    }

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    dbUser.isPrivate = !!isPrivate;
    localDb.save();

    const { passwordHash: _, ...userSafe } = dbUser;
    return res.status(200).json({
      message: `Account is now ${dbUser.isPrivate ? 'private' : 'public'}.`,
      user: userSafe
    });
  } catch (err) {
    console.error('Update privacy error:', err);
    return res.status(500).json({ error: 'Internal server error updating privacy settings.' });
  }
};

export const updateNotifications = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { notificationsEnabled } = req.body;
    if (notificationsEnabled === undefined) {
      return res.status(400).json({ error: 'notificationsEnabled field is required.' });
    }

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    dbUser.notificationsEnabled = !!notificationsEnabled;
    localDb.save();

    const { passwordHash: _, ...userSafe } = dbUser;
    return res.status(200).json({
      message: 'Notification settings updated.',
      user: userSafe
    });
  } catch (err) {
    console.error('Update notifications error:', err);
    return res.status(500).json({ error: 'Internal server error updating notification settings.' });
  }
};

export const updateTheme = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { theme } = req.body;
    if (!theme) {
      return res.status(400).json({ error: 'Theme selection is required.' });
    }

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    dbUser.theme = theme;
    localDb.save();

    const { passwordHash: _, ...userSafe } = dbUser;
    return res.status(200).json({
      message: 'Theme preference saved.',
      user: userSafe
    });
  } catch (err) {
    console.error('Update theme error:', err);
    return res.status(500).json({ error: 'Internal server error updating theme.' });
  }
};

export const deleteAccount = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const userIndex = localDb.users.findIndex(u => u.id === user.id);
    if (userIndex === -1) return res.status(404).json({ error: 'User not found.' });

    // 1. Delete user from the users collection
    localDb.users.splice(userIndex, 1);

    // 2. Delete posts and comments
    localDb.posts = localDb.posts.filter(p => p.userId !== user.id);
    localDb.comments = localDb.comments.filter(c => c.userId !== user.id);

    // 3. Delete stories
    localDb.stories = localDb.stories.filter(s => s.userId !== user.id);

    // 4. Delete saved post associations
    localDb.savedPosts = localDb.savedPosts.filter(s => s.userId !== user.id);

    // 5. Delete messages sent or received
    localDb.messages = localDb.messages.filter(m => m.senderId !== user.id && m.receiverId !== user.id);

    // 6. Delete conversations user participated in
    localDb.conversations = localDb.conversations.filter(c => !c.participants.includes(user.id));

    // 7. Delete notifications received or sent
    localDb.notifications = localDb.notifications.filter(n => n.receiverId !== user.id && n.senderId !== user.id);

    // 8. Delete reels and saved reels
    localDb.reels = localDb.reels.filter(r => r.userId !== user.id);
    localDb.savedReels = localDb.savedReels.filter(sr => sr.userId !== user.id);

    // 9. Remove from follow lists of other users
    localDb.users.forEach(u => {
      if (u.followers) u.followers = u.followers.filter(id => id !== user.id);
      if (u.following) u.following = u.following.filter(id => id !== user.id);
    });

    localDb.save();

    return res.status(200).json({ message: 'Account deleted successfully.' });
  } catch (err) {
    console.error('Delete account error:', err);
    return res.status(500).json({ error: 'Internal server error deleting account.' });
  }
};

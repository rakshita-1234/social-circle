import { Response } from 'express';
import { localDb, ReelDoc, SavedReelDoc, NotificationDoc } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { emitActivity } from '../socket.js';

// Get Reels (Supports paging, dynamic filtering by creator or saved status)
export const getReels = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    const { userId, saved, page = '1', limit = '10' } = req.query;

    if (localDb.reels.length === 0) {
      // Seed default reels
      const creator = localDb.users[0] || {
        id: 'usr_seeded1',
        username: 'neon_vision',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
      };
      
      const seedReels: ReelDoc[] = [
        {
          id: 'rel_seed1',
          userId: creator.id,
          username: creator.username,
          userAvatar: creator.avatarUrl,
          videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
          thumbnailUrl: 'https://images.unsplash.com/photo-1514306191717-452ec28c7814?auto=format&fit=crop&w=300&q=80',
          caption: 'Neon vibes in the city night. 🌆💡 #neon #cyberpunk #citylife',
          likes: [],
          comments: [
            {
              id: 'cmt_seed1',
              userId: 'usr_anon1',
              username: 'city_wanderer',
              userAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
              content: 'Wow, this looks absolutely stunning!',
              createdAt: new Date().toISOString()
            }
          ],
          sharesCount: 12,
          views: [],
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
        },
        {
          id: 'rel_seed2',
          userId: creator.id,
          username: creator.username,
          userAvatar: creator.avatarUrl,
          videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
          thumbnailUrl: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=300&q=80',
          caption: 'Dynamic ocean waves breaking on the shore. 🌊 Feel the calm breeze. #ocean #waves #nature #peaceful',
          likes: [],
          comments: [],
          sharesCount: 45,
          views: [],
          createdAt: new Date(Date.now() - 3600000 * 5).toISOString()
        },
        {
          id: 'rel_seed3',
          userId: creator.id,
          username: creator.username,
          userAvatar: creator.avatarUrl,
          videoUrl: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
          thumbnailUrl: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=400&q=80',
          caption: 'Chasing sunsets and performing kickflips. 🛹🌇 #skater #skateboarding #neon #aesthetic',
          likes: [],
          comments: [],
          sharesCount: 8,
          views: [],
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString()
        }
      ];

      localDb.reels = seedReels;
      localDb.save();
    }

    let list = [...localDb.reels];

    // Filter by specific user's reels (Profile view)
    if (userId) {
      list = list.filter(r => r.userId === userId.toString());
    }

    // Filter by currently authenticated user's saved reels
    if (saved === 'true' && user) {
      const savedReelIds = localDb.savedReels
        .filter(sr => sr.userId === user.id)
        .map(sr => sr.reelId);
      list = list.filter(r => savedReelIds.includes(r.id));
    }

    // Chronological sorting (newest first)
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Paginate
    const p = parseInt(page.toString());
    const l = parseInt(limit.toString());
    const startIndex = (p - 1) * l;
    const paginated = list.slice(startIndex, startIndex + l);

    return res.status(200).json({
      reels: paginated,
      hasMore: startIndex + l < list.length,
      total: list.length
    });
  } catch (err) {
    console.error('Get reels error:', err);
    return res.status(500).json({ error: 'Internal server error fetching reels.' });
  }
};

// Upload Reel
export const uploadReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { videoUrl, caption, thumbnailUrl } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ error: 'Video URL is required to upload a reel.' });
    }

    const newReel: ReelDoc = {
      id: 'rel_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl,
      videoUrl,
      thumbnailUrl: thumbnailUrl || '',
      caption: (caption || '').trim(),
      likes: [],
      comments: [],
      sharesCount: 0,
      views: [user.id], // Creator views initially
      createdAt: new Date().toISOString()
    };

    localDb.reels.unshift(newReel);
    localDb.save();

    emitActivity('activity_update', { type: 'reel_created', reel: newReel });

    return res.status(201).json({
      message: 'Reel uploaded successfully!',
      reel: newReel
    });
  } catch (err) {
    console.error('Upload reel error:', err);
    return res.status(500).json({ error: 'Internal server error uploading reel.' });
  }
};

// Edit Reel Caption & Description
export const editReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reelId } = req.params;
    const { caption, thumbnailUrl } = req.body;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const reel = localDb.reels.find(r => r.id === reelId);
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });

    if (reel.userId !== user.id) {
      return res.status(403).json({ error: 'You are not authorized to edit this reel.' });
    }

    if (caption !== undefined) reel.caption = caption.trim();
    if (thumbnailUrl !== undefined) reel.thumbnailUrl = thumbnailUrl;

    localDb.save();

    emitActivity('activity_update', { type: 'reel_updated', reel });

    return res.status(200).json({
      message: 'Reel updated successfully!',
      reel
    });
  } catch (err) {
    console.error('Edit reel error:', err);
    return res.status(500).json({ error: 'Internal server error editing reel.' });
  }
};

// Delete Own Reel
export const deleteReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reelId } = req.params;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const index = localDb.reels.findIndex(r => r.id === reelId);
    if (index === -1) return res.status(404).json({ error: 'Reel not found.' });

    if (localDb.reels[index].userId !== user.id) {
      return res.status(403).json({ error: 'You are not authorized to delete this reel.' });
    }

    // Filter out saved associations for this reel
    localDb.savedReels = localDb.savedReels.filter(sr => sr.reelId !== reelId);

    // Remove Reel
    localDb.reels.splice(index, 1);
    localDb.save();

    emitActivity('activity_update', { type: 'reel_deleted', reelId });

    return res.status(200).json({ message: 'Reel deleted successfully.' });
  } catch (err) {
    console.error('Delete reel error:', err);
    return res.status(500).json({ error: 'Internal server error deleting reel.' });
  }
};

// Like Reel
export const toggleLikeReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reelId } = req.params;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const reel = localDb.reels.find(r => r.id === reelId);
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });

    const isLiked = reel.likes.includes(user.id);

    if (isLiked) {
      reel.likes = reel.likes.filter(id => id !== user.id);
    } else {
      reel.likes.push(user.id);

      // Create notification for reel owner
      if (reel.userId !== user.id) {
        const notification: NotificationDoc = {
          id: 'not_' + Math.random().toString(36).substr(2, 9),
          receiverId: reel.userId,
          senderId: user.id,
          senderUsername: user.username,
          senderAvatar: user.avatarUrl,
          type: 'like',
          message: 'liked your reel.',
          isRead: false,
          createdAt: new Date().toISOString()
        };
        localDb.notifications.push(notification);
        emitActivity('notification_new', notification, reel.userId);
      }
    }

    localDb.save();

    emitActivity('activity_update', { type: 'reel_liked', reelId, likes: reel.likes, actorId: user.id, isLiked: !isLiked });

    return res.status(200).json({
      message: isLiked ? 'Reel unliked.' : 'Reel liked.',
      likes: reel.likes,
      isLiked: !isLiked
    });
  } catch (err) {
    console.error('Toggle like reel error:', err);
    return res.status(500).json({ error: 'Internal server error toggling like.' });
  }
};

// Comment Reel
export const commentReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reelId } = req.params;
    const { content } = req.body;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content cannot be empty.' });
    }

    const reel = localDb.reels.find(r => r.id === reelId);
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });

    const newComment = {
      id: 'cmt_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl,
      content: content.trim(),
      createdAt: new Date().toISOString()
    };

    reel.comments.push(newComment);

    // Create notification for reel owner
    if (reel.userId !== user.id) {
      const notification: NotificationDoc = {
        id: 'not_' + Math.random().toString(36).substr(2, 9),
        receiverId: reel.userId,
        senderId: user.id,
        senderUsername: user.username,
        senderAvatar: user.avatarUrl,
        type: 'comment',
        message: 'commented on your reel.',
        isRead: false,
        createdAt: new Date().toISOString()
      };
      localDb.notifications.push(notification);
      emitActivity('notification_new', notification, reel.userId);
    }

    localDb.save();

    emitActivity('activity_update', { type: 'reel_commented', reelId, comment: newComment, comments: reel.comments });

    return res.status(201).json({
      message: 'Comment added successfully.',
      comment: newComment,
      comments: reel.comments
    });
  } catch (err) {
    console.error('Comment reel error:', err);
    return res.status(500).json({ error: 'Internal server error adding comment.' });
  }
};

// Save Reel
export const toggleSaveReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reelId } = req.params;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const reel = localDb.reels.find(r => r.id === reelId);
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });

    const existingIndex = localDb.savedReels.findIndex(sr => sr.userId === user.id && sr.reelId === reelId);
    const isSaved = existingIndex !== -1;

    if (isSaved) {
      localDb.savedReels.splice(existingIndex, 1);
    } else {
      const newSaved: SavedReelDoc = {
        id: 'svr_' + Math.random().toString(36).substr(2, 9),
        userId: user.id,
        reelId,
        createdAt: new Date().toISOString()
      };
      localDb.savedReels.push(newSaved);
    }

    localDb.save();

    return res.status(200).json({
      message: isSaved ? 'Reel unsaved.' : 'Reel saved.',
      isSaved: !isSaved
    });
  } catch (err) {
    console.error('Toggle save reel error:', err);
    return res.status(500).json({ error: 'Internal server error saving reel.' });
  }
};

// Log Reel View
export const viewReel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { reelId } = req.params;
    const user = req.user;

    const reel = localDb.reels.find(r => r.id === reelId);
    if (!reel) return res.status(404).json({ error: 'Reel not found.' });

    const viewerId = user ? user.id : 'anon_' + Math.random().toString(36).substr(2, 9);
    
    if (!reel.views) reel.views = [];
    if (!reel.views.includes(viewerId)) {
      reel.views.push(viewerId);
      localDb.save();
      emitActivity('activity_update', { type: 'reel_viewed', reelId, viewsCount: reel.views.length });
    }

    return res.status(200).json({
      viewsCount: reel.views.length
    });
  } catch (err) {
    console.error('Log view reel error:', err);
    return res.status(500).json({ error: 'Internal server error logging view.' });
  }
};

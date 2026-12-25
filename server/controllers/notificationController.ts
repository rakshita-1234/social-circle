import { Response } from 'express';
import { localDb } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { emitActivity } from '../socket.js';

export const getNotifications = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const notifications = localDb.notifications.filter(n => n.receiverId === user.id);

    // Sort newest first
    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.status(200).json({ notifications });
  } catch (err) {
    console.error('Get notifications error:', err);
    return res.status(500).json({ error: 'Internal server error fetching notifications.' });
  }
};

export const markRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { notificationId } = req.params;

    const notification = localDb.notifications.find(n => n.id === notificationId && n.receiverId === user.id);
    if (!notification) {
      return res.status(404).json({ error: 'Notification not found.' });
    }

    notification.isRead = true;
    localDb.save();
    emitActivity('notifications_read', { notificationId }, user.id);

    return res.status(200).json({ message: 'Notification marked as read.', notification });
  } catch (err) {
    console.error('Mark notification read error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const markAllRead = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    let count = 0;
    for (const notification of localDb.notifications) {
      if (notification.receiverId === user.id && !notification.isRead) {
        notification.isRead = true;
        count++;
      }
    }

    if (count > 0) {
      localDb.save();
      emitActivity('notifications_read', { all: true }, user.id);
    }

    return res.status(200).json({ message: 'All notifications marked as read.', count });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

export const getRecentActivity = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const events: { id: string; type: string; userId: string; text: string; createdAt: string }[] = [];

    for (const p of localDb.posts.slice(0, 15)) {
      const preview = p.content ? (p.content.length > 42 ? p.content.slice(0, 42) + '…' : p.content) : 'a photo';
      events.push({
        id: `act_post_${p.id}`,
        type: 'post',
        userId: p.userId,
        text: `@${p.username} shared "${preview}".`,
        createdAt: p.createdAt
      });
    }

    for (const c of localDb.comments.slice(-15)) {
      events.push({
        id: `act_cmt_${c.id}`,
        type: 'comment',
        userId: c.userId,
        text: `@${c.username} commented on a post.`,
        createdAt: c.createdAt
      });
    }

    for (const s of localDb.stories.slice(-10)) {
      events.push({
        id: `act_sty_${s.id}`,
        type: 'story',
        userId: s.userId,
        text: `@${s.username} posted a new story.`,
        createdAt: s.createdAt
      });
    }

    for (const n of localDb.notifications.slice(-20)) {
      if (n.type === 'follow' || n.type === 'like') {
        events.push({
          id: `act_not_${n.id}`,
          type: n.type,
          userId: n.senderId,
          text: n.message
            ? `@${n.senderUsername} ${n.message}`
            : n.type === 'follow'
              ? `@${n.senderUsername} followed a creator.`
              : `@${n.senderUsername} liked a post.`,
          createdAt: n.createdAt
        });
      }
    }

    events.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const trendingHashtags = [...(localDb.hashtags || [])]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 5)
      .map(h => ({
        tag: h.name.startsWith('#') ? h.name : `#${h.name}`,
        count: h.count || 0,
        shares: `${h.count || 0} ${(h.count || 0) === 1 ? 'post' : 'posts'}`
      }));

    return res.status(200).json({
      activities: events.slice(0, 6),
      trendingHashtags
    });
  } catch (err) {
    console.error('Get recent activity error:', err);
    return res.status(500).json({ error: 'Internal server error fetching recent activity.' });
  }
};

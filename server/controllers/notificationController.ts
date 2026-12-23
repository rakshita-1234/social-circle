import { Response } from 'express';
import { localDb } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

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
    }

    return res.status(200).json({ message: 'All notifications marked as read.', count });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

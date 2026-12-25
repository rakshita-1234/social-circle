import { Response } from 'express';
import { localDb, CommentDoc, NotificationDoc } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { emitActivity } from '../socket.js';

export const addComment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const postId = req.params.postId || req.body.postId;
    const { content } = req.body;

    if (!postId) {
      return res.status(400).json({ error: 'Post ID is required.' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment content cannot be empty.' });
    }

    const post = localDb.posts.find(p => p.id === postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const newComment: CommentDoc = {
      id: 'cmt_' + Math.random().toString(36).substr(2, 9),
      postId,
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl,
      content: content.trim(),
      createdAt: new Date().toISOString()
    };

    localDb.comments.push(newComment);

    // Notification to post owner (if not commenting on own post)
    if (post.userId !== user.id) {
      const notification: NotificationDoc = {
        id: 'not_' + Math.random().toString(36).substr(2, 9),
        receiverId: post.userId,
        senderId: user.id,
        senderUsername: user.username,
        senderAvatar: user.avatarUrl,
        type: 'comment',
        postId: post.id,
        isRead: false,
        createdAt: new Date().toISOString()
      };
      localDb.notifications.push(notification);
      emitActivity('notification_new', notification, post.userId);
    }

    // Scan for mentions in comment content
    const mentionRegex = /@([a-zA-Z0-9_]+)/g;
    let match;
    const mentionedUsernames = new Set<string>();
    while ((match = mentionRegex.exec(newComment.content)) !== null) {
      if (match[1].toLowerCase() !== user.username.toLowerCase()) {
        mentionedUsernames.add(match[1].toLowerCase());
      }
    }

    if (mentionedUsernames.size > 0) {
      for (const username of mentionedUsernames) {
        const targetUser = localDb.users.find(u => u.username.toLowerCase() === username);
        if (targetUser) {
          const notification: NotificationDoc = {
            id: 'not_' + Math.random().toString(36).substr(2, 9),
            receiverId: targetUser.id,
            senderId: user.id,
            senderUsername: user.username,
            senderAvatar: user.avatarUrl,
            type: 'mention',
            postId: postId,
            isRead: false,
            createdAt: new Date().toISOString()
          };
          localDb.notifications.unshift(notification);
          emitActivity('notification_new', notification, targetUser.id);
        }
      }
    }

    localDb.save();

    const commentsCount = localDb.comments.filter(c => c.postId === postId).length;
    emitActivity('activity_update', {
      type: 'comment_created',
      postId,
      comment: newComment,
      commentsCount
    });

    return res.status(201).json({
      message: 'Comment added successfully!',
      comment: newComment,
      commentsCount
    });
  } catch (err) {
    console.error('Add comment error:', err);
    return res.status(500).json({ error: 'Internal server error adding comment.' });
  }
};

export const deleteComment = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { commentId } = req.params;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const commentIndex = localDb.comments.findIndex(c => c.id === commentId);
    if (commentIndex === -1) return res.status(404).json({ error: 'Comment not found.' });

    const comment = localDb.comments[commentIndex];
    const post = localDb.posts.find(p => p.id === comment.postId);

    // Permission check: commenter OR post owner can delete
    const isCommenter = comment.userId === user.id;
    const isPostOwner = post && post.userId === user.id;

    if (!isCommenter && !isPostOwner) {
      return res.status(403).json({ error: 'You are not authorized to delete this comment.' });
    }

    localDb.comments.splice(commentIndex, 1);
    localDb.save();

    const commentsCount = localDb.comments.filter(c => c.postId === comment.postId).length;
    emitActivity('activity_update', {
      type: 'comment_deleted',
      postId: comment.postId,
      commentId,
      commentsCount
    });

    return res.status(200).json({ message: 'Comment deleted successfully.', commentsCount });
  } catch (err) {
    console.error('Delete comment error:', err);
    return res.status(500).json({ error: 'Internal server error deleting comment.' });
  }
};

export const getPostComments = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const comments = localDb.comments.filter(c => c.postId === postId);
    
    // Sort oldest first (standard social layout)
    comments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    return res.status(200).json({ comments });
  } catch (err) {
    console.error('Get comments error:', err);
    return res.status(500).json({ error: 'Internal server error fetching comments.' });
  }
};

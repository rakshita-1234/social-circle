import { Response } from 'express';
import { localDb, PostDoc, NotificationDoc, isConnectedToMongo } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import Hashtag from '../models/Hashtag.js';
import { emitActivity } from '../socket.js';

const withCommentsCount = (posts: PostDoc[]) =>
  posts.map(p => ({
    ...p,
    commentsCount: localDb.comments.filter(c => c.postId === p.id).length
  }));

export const createPost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { content, images } = req.body;

    if (!content && (!images || images.length === 0)) {
      return res.status(400).json({ error: 'Post must contain either text content or an image.' });
    }

    const newPost: PostDoc = {
      id: 'pst_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl,
      content: (content || '').trim(),
      images: Array.isArray(images) ? images : [],
      likes: [],
      createdAt: new Date().toISOString()
    };

    localDb.posts.unshift(newPost); // Add to beginning
    localDb.save();

    // Scan for mentions in content
    const mentionRegex = /@([a-zA-Z0-9_]+)/g;
    let match;
    const mentionedUsernames = new Set<string>();
    while ((match = mentionRegex.exec(newPost.content)) !== null) {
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
            postId: newPost.id,
            isRead: false,
            createdAt: new Date().toISOString()
          };
          localDb.notifications.unshift(notification);
          emitActivity('notification_new', notification, targetUser.id);
        }
      }
      localDb.save();
    }

    // Scan for hashtags in content (e.g. #social)
    const hashRegex = /#([a-zA-Z0-9_]+)/g;
    let hMatch;
    const hashtagsInPost = new Set<string>();
    while ((hMatch = hashRegex.exec(newPost.content)) !== null) {
      hashtagsInPost.add(hMatch[1].toLowerCase());
    }

    if (hashtagsInPost.size > 0) {
      for (const name of hashtagsInPost) {
        let tag = localDb.hashtags.find(h => h.name.toLowerCase() === name);
        if (tag) {
          tag.count += 1;
          if (!tag.posts.includes(newPost.id)) {
            tag.posts.push(newPost.id);
          }
        } else {
          tag = {
            id: 'tag_' + Math.random().toString(36).substr(2, 9),
            name: name,
            count: 1,
            posts: [newPost.id],
            createdAt: new Date().toISOString()
          };
          localDb.hashtags.push(tag);
        }

        // Save in MongoDB if connected
        if (isConnectedToMongo) {
          try {
            await Hashtag.updateOne(
              { name: name },
              {
                $setOnInsert: { id: tag.id },
                $inc: { count: 1 },
                $addToSet: { posts: newPost.id }
              },
              { upsert: true }
            );
          } catch (mongoErr) {
            console.error('Failed to sync hashtag to MongoDB:', mongoErr);
          }
        }
      }
      localDb.save();
    }

    const enrichedPost = { ...newPost, commentsCount: 0 };
    emitActivity('activity_update', { type: 'post_created', post: enrichedPost });

    return res.status(201).json({
      message: 'Post created successfully!',
      post: enrichedPost
    });
  } catch (err) {
    console.error('Create post error:', err);
    return res.status(500).json({ error: 'Internal server error creating post.' });
  }
};

export const editPost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const { content, images } = req.body;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const post = localDb.posts.find(p => p.id === postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    if (post.userId !== user.id) {
      return res.status(403).json({ error: 'You are not authorized to edit this post.' });
    }

    if (content !== undefined) post.content = content.trim();
    if (images !== undefined) post.images = Array.isArray(images) ? images : [];

    localDb.save();

    const enrichedPost = { ...post, commentsCount: localDb.comments.filter(c => c.postId === post.id).length };
    emitActivity('activity_update', { type: 'post_updated', post: enrichedPost });

    return res.status(200).json({
      message: 'Post updated successfully!',
      post: enrichedPost
    });
  } catch (err) {
    console.error('Edit post error:', err);
    return res.status(500).json({ error: 'Internal server error editing post.' });
  }
};

export const deletePost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const index = localDb.posts.findIndex(p => p.id === postId);
    if (index === -1) return res.status(404).json({ error: 'Post not found.' });

    if (localDb.posts[index].userId !== user.id) {
      return res.status(403).json({ error: 'You are not authorized to delete this post.' });
    }

    // Delete post comments and saved references as well
    localDb.comments = localDb.comments.filter(c => c.postId !== postId);
    localDb.savedPosts = localDb.savedPosts.filter(s => s.postId !== postId);

    // Remove the post
    localDb.posts.splice(index, 1);
    localDb.save();

    emitActivity('activity_update', { type: 'post_deleted', postId });

    return res.status(200).json({ message: 'Post and its associated comments deleted successfully.' });
  } catch (err) {
    console.error('Delete post error:', err);
    return res.status(500).json({ error: 'Internal server error deleting post.' });
  }
};

export const getFeed = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const following = user.following || [];
    
    // Smart Feed Logic:
    // Filter posts from following OR self.
    // If user follows nobody, fall back to global post feed so the application isn't blank.
    let feedPosts = localDb.posts.filter(p => p.userId === user.id || following.includes(p.userId));

    if (feedPosts.length === 0) {
      feedPosts = localDb.posts; // Fallback to all public posts
    }

    // Sort by chronological order (newest first)
    feedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Support simple pagination (infinite scroll)
    const limit = parseInt((req.query.limit || '10').toString());
    const page = parseInt((req.query.page || '1').toString());
    const startIndex = (page - 1) * limit;
    const paginated = feedPosts.slice(startIndex, startIndex + limit);

    return res.status(200).json({
      posts: withCommentsCount(paginated),
      hasMore: startIndex + limit < feedPosts.length,
      total: feedPosts.length
    });
  } catch (err) {
    console.error('Get feed error:', err);
    return res.status(500).json({ error: 'Internal server error getting feed.' });
  }
};

export const getUserPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { userId } = req.params;
    const posts = localDb.posts.filter(p => p.userId === userId);
    posts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.status(200).json({ posts: withCommentsCount(posts) });
  } catch (err) {
    console.error('Get user posts error:', err);
    return res.status(500).json({ error: 'Internal server error fetching user posts.' });
  }
};

export const toggleLike = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const user = req.user;

    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const post = localDb.posts.find(p => p.id === postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    if (!post.likes) post.likes = [];

    const isLiked = post.likes.includes(user.id);

    if (isLiked) {
      post.likes = post.likes.filter(id => id !== user.id);
    } else {
      post.likes.push(user.id);

      // Create notification for post owner (except if liking own post)
      if (post.userId !== user.id) {
        const notification: NotificationDoc = {
          id: 'not_' + Math.random().toString(36).substr(2, 9),
          receiverId: post.userId,
          senderId: user.id,
          senderUsername: user.username,
          senderAvatar: user.avatarUrl,
          type: 'like',
          postId: post.id,
          isRead: false,
          createdAt: new Date().toISOString()
        };
        localDb.notifications.push(notification);
        emitActivity('notification_new', notification, post.userId);
      }
    }

    localDb.save();

    emitActivity('activity_update', {
      type: 'post_liked',
      postId: post.id,
      likes: post.likes,
      likesCount: post.likes.length,
      actorId: user.id,
      isLiked: !isLiked
    });

    return res.status(200).json({
      message: isLiked ? 'Post unliked.' : 'Post liked.',
      likes: post.likes,
      likesCount: post.likes.length,
      isLiked: !isLiked
    });
  } catch (err) {
    console.error('Toggle like error:', err);
    return res.status(500).json({ error: 'Internal server error toggling like.' });
  }
};

export const searchPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const query = (req.query.q || '').toString().trim().toLowerCase();
    if (!query) {
      return res.status(200).json({ posts: localDb.posts.slice(0, 10) });
    }

    const filtered = localDb.posts.filter(p => 
      p.content.toLowerCase().includes(query) || p.username.toLowerCase().includes(query)
    );

    return res.status(200).json({ posts: filtered });
  } catch (err) {
    console.error('Search posts error:', err);
    return res.status(500).json({ error: 'Internal server error searching posts.' });
  }
};

export const getPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const allPosts = [...localDb.posts];
    allPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return res.status(200).json({ posts: withCommentsCount(allPosts) });
  } catch (err) {
    console.error('Get posts error:', err);
    return res.status(500).json({ error: 'Internal server error fetching posts.' });
  }
};

export const getPostById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const post = localDb.posts.find(p => p.id === postId);
    if (!post) {
      return res.status(404).json({ error: 'Post not found.' });
    }
    return res.status(200).json({ post: withCommentsCount([post])[0] });
  } catch (err) {
    console.error('Get post by ID error:', err);
    return res.status(500).json({ error: 'Internal server error fetching post.' });
  }
};

export const toggleSavePost = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { postId } = req.params;
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const post = localDb.posts.find(p => p.id === postId);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    const existingIndex = localDb.savedPosts.findIndex(s => s.userId === user.id && s.postId === postId);
    const isSaved = existingIndex !== -1;

    if (isSaved) {
      localDb.savedPosts.splice(existingIndex, 1);
    } else {
      const newSaved = {
        id: 'svp_' + Math.random().toString(36).substr(2, 9),
        userId: user.id,
        postId,
        createdAt: new Date().toISOString()
      };
      localDb.savedPosts.push(newSaved);
    }
    localDb.save();

    return res.status(200).json({
      message: isSaved ? 'Post unsaved.' : 'Post saved.',
      isSaved: !isSaved
    });
  } catch (err) {
    console.error('Toggle save post error:', err);
    return res.status(500).json({ error: 'Internal server error toggling save post.' });
  }
};

export const getSavedPosts = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const userSavedIds = localDb.savedPosts
      .filter(s => s.userId === user.id)
      .map(s => s.postId);

    const savedPosts = localDb.posts.filter(p => userSavedIds.includes(p.id));
    savedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.status(200).json({ posts: withCommentsCount(savedPosts) });
  } catch (err) {
    console.error('Get saved posts error:', err);
    return res.status(500).json({ error: 'Internal server error fetching saved posts.' });
  }
};

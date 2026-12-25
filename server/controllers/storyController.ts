import { Response } from 'express';
import { localDb, StoryDoc, isConnectedToMongo } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import Story from '../models/Story.js';
import { emitActivity } from '../socket.js';

export const createStory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { mediaUrl, mediaType } = req.body;

    if (!mediaUrl) {
      return res.status(400).json({ error: 'Story media URL (image or video) is required.' });
    }

    const newStory: StoryDoc = {
      id: 'sty_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl,
      mediaUrl,
      mediaType: mediaType === 'video' ? 'video' : 'image',
      views: [],
      createdAt: new Date().toISOString()
    };

    localDb.stories.push(newStory);
    localDb.save();

    emitActivity('activity_update', { type: 'story_created', story: newStory });

    return res.status(201).json({
      message: 'Story posted successfully!',
      story: newStory
    });
  } catch (err) {
    console.error('Create story error:', err);
    return res.status(500).json({ error: 'Internal server error creating story.' });
  }
};

export const getActiveStories = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    // Filter stories created in last 24 hours
    const limitTime = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    // Purge expired stories dynamically to keep file clean
    const totalStoriesCount = localDb.stories.length;
    localDb.stories = localDb.stories.filter(s => s.createdAt >= limitTime);
    
    if (localDb.stories.length !== totalStoriesCount) {
      localDb.save();
    }

    // Now, we group active stories by userId
    const grouped: {
      [userId: string]: {
        userId: string;
        username: string;
        userAvatar: string;
        stories: StoryDoc[];
      };
    } = {};

    // Grouping
    for (const story of localDb.stories) {
      if (!grouped[story.userId]) {
        grouped[story.userId] = {
          userId: story.userId,
          username: story.username,
          userAvatar: story.userAvatar,
          stories: []
        };
      }
      grouped[story.userId].stories.push(story);
    }

    // Sort users: current user first if they have stories, then chronological of newest story
    const list = Object.values(grouped);
    list.sort((a, b) => {
      if (a.userId === user.id) return -1;
      if (b.userId === user.id) return 1;
      
      const maxA = Math.max(...a.stories.map(s => new Date(s.createdAt).getTime()));
      const maxB = Math.max(...b.stories.map(s => new Date(s.createdAt).getTime()));
      return maxB - maxA;
    });

    return res.status(200).json({ activeStories: list });
  } catch (err) {
    console.error('Get active stories error:', err);
    return res.status(500).json({ error: 'Internal server error fetching active stories.' });
  }
};

export const markStoryAsSeen = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { storyId } = req.params;
    const storyIndex = localDb.stories.findIndex(s => s.id === storyId);
    if (storyIndex === -1) {
      return res.status(404).json({ error: 'Story not found.' });
    }

    const story = localDb.stories[storyIndex];
    if (!story.views) {
      story.views = [];
    }

    if (!story.views.includes(user.id)) {
      story.views.push(user.id);
      
      // Update in MongoDB if connected
      if (isConnectedToMongo) {
        try {
          await Story.updateOne({ id: storyId }, { $addToSet: { views: user.id } });
        } catch (mongoErr) {
          console.error('Failed to update story view in MongoDB:', mongoErr);
        }
      }
      localDb.save();
      emitActivity('activity_update', { type: 'story_seen', storyId, userId: user.id, views: story.views });
    }

    return res.status(200).json({ message: 'Story marked as seen.', story });
  } catch (err) {
    console.error('Mark story as seen error:', err);
    return res.status(500).json({ error: 'Internal server error marking story as seen.' });
  }
};

export const deleteStory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { storyId } = req.params;
    const storyIndex = localDb.stories.findIndex(s => s.id === storyId);
    if (storyIndex === -1) {
      return res.status(404).json({ error: 'Story not found.' });
    }

    const story = localDb.stories[storyIndex];
    if (story.userId !== user.id) {
      return res.status(403).json({ error: 'Forbidden. You can only delete your own stories.' });
    }

    // Delete from MongoDB if connected
    if (isConnectedToMongo) {
      try {
        await Story.deleteOne({ id: storyId });
      } catch (mongoErr) {
        console.error('Failed to delete story from MongoDB:', mongoErr);
      }
    }

    // Delete from localDb
    localDb.stories.splice(storyIndex, 1);
    localDb.save();

    emitActivity('activity_update', { type: 'story_deleted', storyId, userId: user.id });

    return res.status(200).json({ message: 'Story deleted successfully.' });
  } catch (err) {
    console.error('Delete story error:', err);
    return res.status(500).json({ error: 'Internal server error deleting story.' });
  }
};

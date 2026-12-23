import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { localDb, isConnectedToMongo } from '../db.js';

import LiveStream from '../models/LiveStream.js';
import LiveMessage from '../models/LiveMessage.js';
import AudioRoom from '../models/AudioRoom.js';
import RoomParticipant from '../models/RoomParticipant.js';
import CreatorProfile from '../models/CreatorProfile.js';
import Subscription from '../models/Subscription.js';
import Donation from '../models/Donation.js';

const generateId = () => Math.random().toString(36).substring(2, 15);

// Lazy init or retrieve creator profile
export const getOrCreateProfile = async (userId: string, username: string): Promise<any> => {
  let profile = localDb.creatorProfiles.find(p => p.userId === userId);
  if (!profile) {
    const newProfileData = {
      id: userId,
      userId: userId,
      isVerified: false,
      bio: 'Professional Digital Creator',
      subscriptionPlans: [
        { id: 'bronze_' + userId, name: 'Bronze Supporter', price: 4.99, description: 'Exclusive behind-the-scenes content & posts', interval: 'month' },
        { id: 'gold_' + userId, name: 'Gold VIP Pass', price: 9.99, description: 'All perks + priority replies & exclusive lives', interval: 'month' }
      ],
      tipsReceived: 0,
      donationsReceived: 0,
      earnings: 0,
      subscribers: [],
      followersGrowth: [
        { date: 'Mon', count: 120 },
        { date: 'Tue', count: 145 },
        { date: 'Wed', count: 190 },
        { date: 'Thu', count: 210 },
        { date: 'Fri', count: 280 },
        { date: 'Sat', count: 350 },
        { date: 'Sun', count: 420 }
      ],
      views: 18400,
      watchTime: 12450, // minutes
      engagement: 8.7, // percentage
      storyAnalytics: [
        { storyId: 'story_1', title: 'Morning Coffee Vibe', views: 320, engagement: 12 },
        { storyId: 'story_2', title: 'Upcoming Project Teaser', views: 480, engagement: 21 },
        { storyId: 'story_3', title: 'Late Night Coding', views: 250, engagement: 8 }
      ],
      reelAnalytics: [
        { reelId: 'reel_1', title: 'How to code in 2026', views: 2400, likes: 420, comments: 45 },
        { reelId: 'reel_2', title: 'Desk setup transformation', views: 5200, likes: 890, comments: 112 },
        { reelId: 'reel_3', title: 'Why remote work wins', views: 1800, likes: 310, comments: 19 }
      ],
      liveAnalytics: [
        { streamId: 'live_1', title: 'Creator Q&A Session', peakViewers: 85, duration: 45, earnings: 45.00 },
        { streamId: 'live_2', title: 'Build a Creator Platform', peakViewers: 142, duration: 120, earnings: 180.00 }
      ],
      audienceDemographics: [
        { country: 'United States', percentage: 40 },
        { country: 'India', percentage: 25 },
        { country: 'United Kingdom', percentage: 15 },
        { country: 'Germany', percentage: 10 },
        { country: 'Others', percentage: 10 }
      ],
      bestPostingTime: '7:00 PM',
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      try {
        const dbProfile = new CreatorProfile(newProfileData);
        await dbProfile.save();
      } catch (err) {
        console.error('Error saving creator profile to MongoDB:', err);
      }
    }
    localDb.creatorProfiles.push(newProfileData);
    localDb.save();
    profile = newProfileData;
  }
  return profile;
};

// ==========================================
// LIVE STREAM CONTROLLERS
// ==========================================

export const createLiveStream = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, description, category, visibility, thumbnailUrl } = req.body;
    if (!title) {
      res.status(400).json({ error: 'Title is required to go live' });
      return;
    }

    const user = req.user!;
    const streamId = generateId();
    const newStream = {
      id: streamId,
      hostId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      title,
      description: description || '',
      category: category || 'General Chat',
      thumbnailUrl: thumbnailUrl || 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=600&q=80',
      status: 'live' as const,
      visibility: visibility || 'public',
      viewerCount: 1, // host is viewer 1
      guests: [],
      invitedGuests: [],
      reports: 0,
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbStream = new LiveStream(newStream);
      await dbStream.save();
    }
    localDb.liveStreams.push(newStream);
    localDb.save();

    // Fetch and update creator profile analytics log
    const profile = await getOrCreateProfile(user.id, user.username);
    profile.liveAnalytics.push({
      streamId: streamId,
      title: title,
      peakViewers: 1,
      duration: 0,
      earnings: 0
    });
    localDb.save();

    res.status(201).json({ message: 'Live stream started', stream: newStream });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to start live stream' });
  }
};

export const getLiveStreams = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const activeStreams = localDb.liveStreams.filter(s => s.status === 'live');
    res.json({ streams: activeStreams });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve active live streams' });
  }
};

export const getLiveStreamById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const stream = localDb.liveStreams.find(s => s.id === id);
    if (!stream) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }
    res.json({ stream });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve live stream' });
  }
};

export const endLiveStream = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const streamIndex = localDb.liveStreams.findIndex(s => s.id === id);
    if (streamIndex === -1) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }

    const stream = localDb.liveStreams[streamIndex];
    if (stream.hostId !== req.user!.id) {
      res.status(403).json({ error: 'Only the host can end the live stream' });
      return;
    }

    stream.status = 'ended';
    stream.savedReplayUrl = 'https://assets.mixkit.co/videos/preview/mixkit-stars-in-space-background-1611-large.mp4'; // mock replay

    if (isConnectedToMongo) {
      await LiveStream.updateOne({ id }, { $set: { status: 'ended', savedReplayUrl: stream.savedReplayUrl } });
    }
    localDb.save();

    res.json({ message: 'Live stream ended successfully', stream });
  } catch (err) {
    res.status(500).json({ error: 'Failed to end live stream' });
  }
};

export const inviteGuestToLive = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { guestId } = req.body;
    if (!guestId) {
      res.status(400).json({ error: 'Guest user ID is required' });
      return;
    }

    const stream = localDb.liveStreams.find(s => s.id === id);
    if (!stream) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }

    if (!stream.invitedGuests.includes(guestId)) {
      stream.invitedGuests.push(guestId);
      if (isConnectedToMongo) {
        await LiveStream.updateOne({ id }, { $push: { invitedGuests: guestId } });
      }
      localDb.save();
    }

    res.json({ message: 'Guest invited successfully', stream });
  } catch (err) {
    res.status(500).json({ error: 'Failed to invite guest' });
  }
};

export const addLiveComment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // streamId
    const { content } = req.body;
    if (!content) {
      res.status(400).json({ error: 'Comment content is required' });
      return;
    }

    const user = req.user!;
    const messageId = generateId();
    const comment = {
      id: messageId,
      streamId: id,
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      content,
      isPinned: false,
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbMessage = new LiveMessage(comment);
      await dbMessage.save();
    }
    localDb.liveMessages.push(comment);
    localDb.save();

    res.status(201).json({ comment });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add live chat comment' });
  }
};

export const getLiveComments = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // streamId
    const comments = localDb.liveMessages.filter(m => m.streamId === id);
    res.json({ comments });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load comments' });
  }
};

export const pinComment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // streamId
    const { commentId } = req.body;

    const stream = localDb.liveStreams.find(s => s.id === id);
    if (!stream) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }

    if (stream.hostId !== req.user!.id) {
      res.status(403).json({ error: 'Only the host can pin comments' });
      return;
    }

    // Reset all other comments' isPinned status for this stream
    localDb.liveMessages.forEach(m => {
      if (m.streamId === id) {
        m.isPinned = m.id === commentId;
      }
    });

    stream.pinnedCommentId = commentId || null;

    if (isConnectedToMongo) {
      await LiveMessage.updateMany({ streamId: id }, { $set: { isPinned: false } });
      if (commentId) {
        await LiveMessage.updateOne({ id: commentId }, { $set: { isPinned: true } });
      }
      await LiveStream.updateOne({ id }, { $set: { pinnedCommentId: commentId || null } });
    }
    localDb.save();

    res.json({ message: 'Comment pin status updated', stream });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update pin comment status' });
  }
};

export const reportLiveStream = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const stream = localDb.liveStreams.find(s => s.id === id);
    if (!stream) {
      res.status(404).json({ error: 'Live stream not found' });
      return;
    }

    stream.reports = (stream.reports || 0) + 1;
    if (isConnectedToMongo) {
      await LiveStream.updateOne({ id }, { $inc: { reports: 1 } });
    }
    localDb.save();

    res.json({ message: 'Live stream reported successfully', reportsCount: stream.reports });
  } catch (err) {
    res.status(500).json({ error: 'Failed to report stream' });
  }
};

export const getLiveHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const history = localDb.liveStreams.filter(s => s.hostId === req.user!.id || s.guests.includes(req.user!.id));
    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load live history' });
  }
};


// ==========================================
// AUDIO ROOM CONTROLLERS
// ==========================================

export const createAudioRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, privacy } = req.body;
    if (!title) {
      res.status(400).json({ error: 'Title is required for Audio Room' });
      return;
    }

    const user = req.user!;
    const roomId = generateId();
    const newRoom = {
      id: roomId,
      hostId: user.id,
      hostName: user.name,
      hostAvatar: user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
      title,
      privacy: privacy || 'public',
      status: 'active' as const,
      speakers: [user.id],
      listeners: [],
      raisedHands: [],
      invitedSpeakers: [],
      mutedSpeakers: [],
      reactions: [],
      chat: [],
      createdAt: new Date()
    };

    const hostParticipant = {
      id: generateId(),
      roomId,
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl || '',
      role: 'host' as const,
      isMuted: false,
      raisedHand: false,
      joinedAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbRoom = new AudioRoom(newRoom);
      await dbRoom.save();

      const dbParticipant = new RoomParticipant(hostParticipant);
      await dbParticipant.save();
    }

    localDb.audioRooms.push(newRoom);
    localDb.roomParticipants.push(hostParticipant);
    localDb.save();

    res.status(201).json({ message: 'Audio Room created successfully', room: newRoom });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create Audio Room' });
  }
};

export const getAudioRooms = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const activeRooms = localDb.audioRooms.filter(r => r.status === 'active');
    res.json({ rooms: activeRooms });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load active Audio Rooms' });
  }
};

export const getAudioRoomById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Audio Room not found' });
      return;
    }
    const participants = localDb.roomParticipants.filter(p => p.roomId === id);
    res.json({ room, participants });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve Audio Room details' });
  }
};

export const endAudioRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const roomIndex = localDb.audioRooms.findIndex(r => r.id === id);
    if (roomIndex === -1) {
      res.status(404).json({ error: 'Audio Room not found' });
      return;
    }

    const room = localDb.audioRooms[roomIndex];
    if (room.hostId !== req.user!.id) {
      res.status(403).json({ error: 'Only the host can end the audio room' });
      return;
    }

    room.status = 'ended';
    room.recordingUrl = 'https://assets.mixkit.co/music/preview/mixkit-tech-house-vibes-130.mp3'; // mock recording

    if (isConnectedToMongo) {
      await AudioRoom.updateOne({ id }, { $set: { status: 'ended', recordingUrl: room.recordingUrl } });
    }
    localDb.save();

    res.json({ message: 'Audio Room ended and recording saved', room });
  } catch (err) {
    res.status(500).json({ error: 'Failed to end Audio Room' });
  }
};

export const joinAudioRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Audio room not found' });
      return;
    }

    const user = req.user!;
    
    // Check if participant already exists
    let p = localDb.roomParticipants.find(part => part.roomId === id && part.userId === user.id);
    if (!p) {
      p = {
        id: generateId(),
        roomId: id,
        userId: user.id,
        username: user.username,
        userAvatar: user.avatarUrl || '',
        role: 'listener' as const,
        isMuted: false,
        raisedHand: false,
        joinedAt: new Date()
      };
      localDb.roomParticipants.push(p);

      if (isConnectedToMongo) {
        const dbPart = new RoomParticipant(p);
        await dbPart.save();
      }
    }

    // Add to room tracking list
    if (!room.listeners.includes(user.id) && !room.speakers.includes(user.id) && room.hostId !== user.id) {
      room.listeners.push(user.id);
      if (isConnectedToMongo) {
        await AudioRoom.updateOne({ id }, { $push: { listeners: user.id } });
      }
    }
    localDb.save();

    const allParticipants = localDb.roomParticipants.filter(part => part.roomId === id);
    res.json({ room, participant: p, participants: allParticipants });
  } catch (err) {
    res.status(500).json({ error: 'Failed to join Audio Room' });
  }
};

export const leaveAudioRoom = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const room = localDb.audioRooms.find(r => r.id === id);
    const user = req.user!;

    if (room) {
      room.listeners = room.listeners.filter(lid => lid !== user.id);
      room.speakers = room.speakers.filter(sid => sid !== user.id);
      room.raisedHands = room.raisedHands.filter(rid => rid !== user.id);

      if (isConnectedToMongo) {
        await AudioRoom.updateOne({ id }, {
          $pull: { listeners: user.id, speakers: user.id, raisedHands: user.id }
        });
      }
    }

    // Remove local participant record
    localDb.roomParticipants = localDb.roomParticipants.filter(p => !(p.roomId === id && p.userId === user.id));
    if (isConnectedToMongo) {
      await RoomParticipant.deleteOne({ roomId: id, userId: user.id });
    }
    localDb.save();

    res.json({ message: 'Left Audio Room successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to leave Audio Room' });
  }
};

export const raiseHand = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { raised } = req.body; // boolean
    const user = req.user!;

    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    const participant = localDb.roomParticipants.find(p => p.roomId === id && p.userId === user.id);
    if (participant) {
      participant.raisedHand = raised;
    }

    if (raised) {
      if (!room.raisedHands.includes(user.id)) room.raisedHands.push(user.id);
    } else {
      room.raisedHands = room.raisedHands.filter(uid => uid !== user.id);
    }

    if (isConnectedToMongo) {
      await RoomParticipant.updateOne({ roomId: id, userId: user.id }, { $set: { raisedHand: raised } });
      if (raised) {
        await AudioRoom.updateOne({ id }, { $addToSet: { raisedHands: user.id } });
      } else {
        await AudioRoom.updateOne({ id }, { $pull: { raisedHands: user.id } });
      }
    }
    localDb.save();

    res.json({ room, raisedHand: raised });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update hand raise status' });
  }
};

export const inviteSpeaker = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    if (room.hostId !== req.user!.id) {
      res.status(403).json({ error: 'Only the host can invite speakers' });
      return;
    }

    if (!room.invitedSpeakers.includes(userId)) {
      room.invitedSpeakers.push(userId);
    }

    // Auto-approve speaker role change for ease of testing/simulation
    const participant = localDb.roomParticipants.find(p => p.roomId === id && p.userId === userId);
    if (participant) {
      participant.role = 'speaker';
      participant.raisedHand = false;
    }
    room.speakers.push(userId);
    room.listeners = room.listeners.filter(lid => lid !== userId);
    room.raisedHands = room.raisedHands.filter(rid => rid !== userId);

    if (isConnectedToMongo) {
      await AudioRoom.updateOne({ id }, {
        $addToSet: { invitedSpeakers: userId, speakers: userId },
        $pull: { listeners: userId, raisedHands: userId }
      });
      await RoomParticipant.updateOne({ roomId: id, userId }, { $set: { role: 'speaker', raisedHand: false } });
    }
    localDb.save();

    res.json({ message: 'User invited and promoted to Speaker', room });
  } catch (err) {
    res.status(500).json({ error: 'Failed to invite speaker' });
  }
};

export const removeSpeaker = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId } = req.body;

    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    if (room.hostId !== req.user!.id) {
      res.status(403).json({ error: 'Only the host can demote speakers' });
      return;
    }

    const participant = localDb.roomParticipants.find(p => p.roomId === id && p.userId === userId);
    if (participant) {
      participant.role = 'listener';
    }

    room.speakers = room.speakers.filter(sid => sid !== userId);
    if (!room.listeners.includes(userId)) room.listeners.push(userId);

    if (isConnectedToMongo) {
      await AudioRoom.updateOne({ id }, {
        $pull: { speakers: userId },
        $addToSet: { listeners: userId }
      });
      await RoomParticipant.updateOne({ roomId: id, userId }, { $set: { role: 'listener' } });
    }
    localDb.save();

    res.json({ message: 'Speaker demoted to Listener', room });
  } catch (err) {
    res.status(500).json({ error: 'Failed to demote speaker' });
  }
};

export const muteSpeaker = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { userId, mute } = req.body; // boolean

    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }

    // Host can mute anyone. Users can also mute themselves.
    if (room.hostId !== req.user!.id && req.user!.id !== userId) {
      res.status(403).json({ error: 'Unauthorized to mute this participant' });
      return;
    }

    const participant = localDb.roomParticipants.find(p => p.roomId === id && p.userId === userId);
    if (participant) {
      participant.isMuted = mute;
    }

    if (mute) {
      if (!room.mutedSpeakers.includes(userId)) room.mutedSpeakers.push(userId);
    } else {
      room.mutedSpeakers = room.mutedSpeakers.filter(uid => uid !== userId);
    }

    if (isConnectedToMongo) {
      await RoomParticipant.updateOne({ roomId: id, userId }, { $set: { isMuted: mute } });
      if (mute) {
        await AudioRoom.updateOne({ id }, { $addToSet: { mutedSpeakers: userId } });
      } else {
        await AudioRoom.updateOne({ id }, { $pull: { mutedSpeakers: userId } });
      }
    }
    localDb.save();

    res.json({ message: mute ? 'Speaker muted' : 'Speaker unmuted', room });
  } catch (err) {
    res.status(500).json({ error: 'Failed to change mute state' });
  }
};

export const addRoomComment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // roomId
    const { content } = req.body;
    if (!content) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    const user = req.user!;
    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Audio room not found' });
      return;
    }

    const message = {
      id: generateId(),
      userId: user.id,
      username: user.username,
      userAvatar: user.avatarUrl || '',
      content,
      createdAt: new Date().toISOString()
    };

    room.chat.push(message);

    if (isConnectedToMongo) {
      await AudioRoom.updateOne({ id }, { $push: { chat: message } });
    }
    localDb.save();

    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send room chat message' });
  }
};

export const addRoomReaction = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params; // roomId
    const { emoji } = req.body;
    if (!emoji) {
      res.status(400).json({ error: 'Emoji is required' });
      return;
    }

    const user = req.user!;
    const room = localDb.audioRooms.find(r => r.id === id);
    if (!room) {
      res.status(404).json({ error: 'Audio room not found' });
      return;
    }

    const reaction = {
      userId: user.id,
      emoji,
      timestamp: new Date().toISOString()
    };

    room.reactions.push(reaction);
    // Keep reactions list tidy by slicing latest 50
    if (room.reactions.length > 50) {
      room.reactions = room.reactions.slice(-50);
    }

    if (isConnectedToMongo) {
      await AudioRoom.updateOne({ id }, { $push: { reactions: reaction } });
    }
    localDb.save();

    res.status(201).json({ reaction });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send emoji reaction' });
  }
};

export const getRoomHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const history = localDb.audioRooms.filter(r => r.hostId === req.user!.id || r.speakers.includes(req.user!.id));
    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve room history' });
  }
};


// ==========================================
// CREATOR STUDIO CONTROLLERS
// ==========================================

export const getCreatorAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const profile = await getOrCreateProfile(user.id, user.username);
    res.json({ analytics: profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load creator analytics' });
  }
};


// ==========================================
// MONETIZATION CONTROLLERS
// ==========================================

export const getCreatorProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { userId } = req.params;
    const profile = await getOrCreateProfile(userId, 'Creator');
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve creator profile' });
  }
};

export const createCreatorProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const { bio, subscriptionPlans } = req.body;
    const profile = await getOrCreateProfile(user.id, user.username);

    if (bio !== undefined) profile.bio = bio;
    if (subscriptionPlans !== undefined) profile.subscriptionPlans = subscriptionPlans;

    if (isConnectedToMongo) {
      await CreatorProfile.updateOne({ id: user.id }, { $set: { bio: profile.bio, subscriptionPlans: profile.subscriptionPlans } });
    }
    localDb.save();

    res.json({ message: 'Creator profile updated successfully', profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update creator profile' });
  }
};

export const toggleVerifyCreator = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const profile = await getOrCreateProfile(user.id, user.username);
    profile.isVerified = !profile.isVerified;

    if (isConnectedToMongo) {
      await CreatorProfile.updateOne({ id: user.id }, { $set: { isVerified: profile.isVerified } });
    }
    localDb.save();

    res.json({ message: `Verification status updated to ${profile.isVerified}`, profile });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle creator verification' });
  }
};

export const submitDonation = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { creatorId, amount, message, type } = req.body; // type: 'tip' | 'donation'
    if (!creatorId || !amount || amount <= 0) {
      res.status(400).json({ error: 'Creator ID and valid amount are required' });
      return;
    }

    const donor = req.user!;
    const donationId = generateId();

    const newDonation = {
      id: donationId,
      donorId: donor.id,
      donorName: donor.name || donor.username,
      creatorId,
      amount: Number(amount),
      message: message || '',
      type: type || 'tip',
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbDonation = new Donation(newDonation);
      await dbDonation.save();
    }
    localDb.donations.push(newDonation);

    // Credit Creator Profile
    const profile = await getOrCreateProfile(creatorId, 'Creator');
    profile.earnings = (profile.earnings || 0) + Number(amount);
    if (type === 'donation') {
      profile.donationsReceived = (profile.donationsReceived || 0) + Number(amount);
    } else {
      profile.tipsReceived = (profile.tipsReceived || 0) + Number(amount);
    }

    if (isConnectedToMongo) {
      await CreatorProfile.updateOne({ id: creatorId }, {
        $inc: { earnings: Number(amount), [type === 'donation' ? 'donationsReceived' : 'tipsReceived']: Number(amount) }
      });
    }

    // Push notification to creator
    const creatorUser = localDb.users.find(u => u.id === creatorId);
    if (creatorUser) {
      const notifId = generateId();
      const notification = {
        id: notifId,
        receiverId: creatorId,
        senderId: donor.id,
        senderUsername: donor.username,
        senderAvatar: donor.avatarUrl || '',
        type: 'mention' as const, // standard type representing tip/monetization
        isRead: false,
        createdAt: new Date().toISOString()
      };
      localDb.notifications.push(notification);
    }

    localDb.save();

    res.status(201).json({ message: 'Monetization transaction completed successfully', donation: newDonation });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process monetization transaction' });
  }
};

export const subscribeToCreator = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { creatorId, planId } = req.body;
    if (!creatorId || !planId) {
      res.status(400).json({ error: 'Creator ID and Plan ID are required' });
      return;
    }

    const user = req.user!;
    const profile = await getOrCreateProfile(creatorId, 'Creator');
    const plan = profile.subscriptionPlans.find((p: any) => p.id === planId);
    if (!plan) {
      res.status(404).json({ error: 'Subscription plan not found' });
      return;
    }

    const subscriptionId = generateId();
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1); // 1-month duration

    const newSub = {
      id: subscriptionId,
      subscriberId: user.id,
      creatorId,
      planId,
      planName: plan.name,
      price: plan.price,
      status: 'active' as const,
      expiresAt,
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbSub = new Subscription(newSub);
      await dbSub.save();
    }
    localDb.subscriptions.push(newSub);

    // Credit Creator Earnings and Subscriber list
    profile.earnings = (profile.earnings || 0) + plan.price;
    if (!profile.subscribers.includes(user.id)) {
      profile.subscribers.push(user.id);
    }

    if (isConnectedToMongo) {
      await CreatorProfile.updateOne({ id: creatorId }, {
        $inc: { earnings: plan.price },
        $addToSet: { subscribers: user.id }
      });
    }

    localDb.save();

    res.status(201).json({ message: 'Subscribed successfully', subscription: newSub });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process subscription' });
  }
};

export const getEarnings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user!;
    const profile = await getOrCreateProfile(user.id, user.username);
    const earningsHistory = localDb.donations.filter(d => d.creatorId === user.id);
    const subsCount = profile.subscribers.length;

    res.json({
      earnings: profile.earnings,
      tips: profile.tipsReceived,
      donations: profile.donationsReceived,
      subscribersCount: subsCount,
      history: earningsHistory
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve earnings details' });
  }
};


// ==========================================
// MEDIA MANAGEMENT (CLOUDINARY SIMULATION)
// ==========================================

export const getMediaLibrary = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Generate an automatic media library populated from current user's stories, reels, posts, and fallback values
    const user = req.user!;
    const userPosts = localDb.posts.filter(p => p.userId === user.id);
    const userStories = localDb.stories.filter(s => s.userId === user.id);
    const userReels = localDb.reels.filter(r => r.userId === user.id);

    const mediaList: any[] = [];

    userPosts.forEach(p => {
      if (p.images && p.images.length > 0) {
        p.images.forEach((img, index) => {
          mediaList.push({
            id: `post_${p.id}_${index}`,
            type: 'image',
            url: img,
            context: 'Post Attachment',
            createdAt: p.createdAt,
            size: '256 KB',
            optimized: true
          });
        });
      }
    });

    userStories.forEach(s => {
      mediaList.push({
        id: `story_${s.id}`,
        type: s.mediaType || 'image',
        url: s.mediaUrl,
        context: 'Story Media',
        createdAt: s.createdAt,
        size: '1.2 MB',
        optimized: true
      });
    });

    userReels.forEach(r => {
      mediaList.push({
        id: `reel_${r.id}`,
        type: 'video',
        url: r.videoUrl,
        context: 'Reel Video',
        createdAt: r.createdAt,
        size: '4.8 MB',
        optimized: true
      });
    });

    // Fallback creative default templates in case list is empty
    if (mediaList.length === 0) {
      mediaList.push(
        {
          id: 'mock_media_1',
          type: 'image',
          url: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=600&q=80',
          context: 'Stream Thumbnail',
          createdAt: new Date().toISOString(),
          size: '145 KB',
          optimized: true
        },
        {
          id: 'mock_media_2',
          type: 'video',
          url: 'https://assets.mixkit.co/videos/preview/mixkit-stars-in-space-background-1611-large.mp4',
          context: 'Intro Video Clip',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          size: '3.4 MB',
          optimized: true
        }
      );
    }

    res.json({ media: mediaList });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve media library' });
  }
};

export const uploadMedia = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { url, type, context } = req.body;
    if (!url) {
      res.status(400).json({ error: 'Media URL or Base64 is required' });
      return;
    }

    const newMedia = {
      id: generateId(),
      type: type || 'image',
      url,
      context: context || 'Uploaded Media',
      createdAt: new Date().toISOString(),
      size: '450 KB',
      optimized: true
    };

    res.status(201).json({ message: 'Media successfully uploaded to Creator Cloud Storage (Cloudinary Optimized)', media: newMedia });
  } catch (err) {
    res.status(500).json({ error: 'Failed to upload media asset' });
  }
};

export const deleteMedia = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { mediaId } = req.params;
    res.json({ message: 'Media successfully deleted from Creator Library and CDN caches', mediaId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete media asset' });
  }
};

export const replaceMedia = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { mediaId } = req.params;
    const { newUrl } = req.body;
    if (!newUrl) {
      res.status(400).json({ error: 'Replacement URL is required' });
      return;
    }
    res.json({ message: 'Media asset successfully replaced at CDN location', mediaId, url: newUrl });
  } catch (err) {
    res.status(500).json({ error: 'Failed to replace media asset' });
  }
};

export const optimizeMedia = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { mediaId } = req.params;
    const { format, quality, width } = req.body; // WebP compression options
    res.json({
      message: 'Media asset successfully optimized via Cloudinary Transform Engine',
      mediaId,
      transformations: { format: format || 'webp', quality: quality || 'auto', width: width || 800 },
      optimizedUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80&fm=webp'
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to optimize media asset' });
  }
};

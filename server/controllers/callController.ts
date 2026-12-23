import { Response } from 'express';
import { localDb, isConnectedToMongo, CallHistoryDoc } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import CallHistory from '../models/CallHistory.js';

// Get Call History
export const getCallHistory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    // Filter call histories for the current user (either caller or receiver)
    const calls = localDb.callHistories.filter(
      c => c.callerId === user.id || c.receiverId === user.id
    );

    // Populate Caller and Receiver details dynamically from localDb.users
    const populatedCalls = calls.map(call => {
      const callerUser = localDb.users.find(u => u.id === call.callerId);
      const receiverUser = localDb.users.find(u => u.id === call.receiverId);

      return {
        id: call.id,
        callerId: call.callerId,
        receiverId: call.receiverId,
        duration: call.duration,
        type: call.type,
        status: call.status,
        createdAt: call.createdAt,
        caller: callerUser ? {
          id: callerUser.id,
          username: callerUser.username,
          name: callerUser.name,
          avatarUrl: callerUser.avatarUrl
        } : { id: call.callerId, username: 'deleted', name: 'Deleted User', avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80' },
        receiver: receiverUser ? {
          id: receiverUser.id,
          username: receiverUser.username,
          name: receiverUser.name,
          avatarUrl: receiverUser.avatarUrl
        } : { id: call.receiverId, username: 'deleted', name: 'Deleted User', avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80' }
      };
    });

    // Sort newest first
    populatedCalls.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.status(200).json({ calls: populatedCalls });
  } catch (err) {
    console.error('Get call history error:', err);
    return res.status(500).json({ error: 'Internal server error fetching call history.' });
  }
};

// Delete single Call History Entry
export const deleteCallHistoryEntry = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    if (!id) return res.status(400).json({ error: 'Call History Entry ID is required.' });

    const index = localDb.callHistories.findIndex(c => c.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Call history record not found.' });
    }

    const callRecord = localDb.callHistories[index];
    // Security check: Only allow caller or receiver to delete it
    if (callRecord.callerId !== user.id && callRecord.receiverId !== user.id) {
      return res.status(403).json({ error: 'Unauthorized to delete this record.' });
    }

    // Remove from array
    localDb.callHistories.splice(index, 1);
    localDb.save();

    // Sync to Mongo if connected
    if (isConnectedToMongo) {
      try {
        await CallHistory.deleteOne({ id });
      } catch (mongoErr) {
        console.error('Failed to sync CallHistory delete to MongoDB:', mongoErr);
      }
    }

    return res.status(200).json({ message: 'Call history record deleted successfully.', id });
  } catch (err) {
    console.error('Delete call history record error:', err);
    return res.status(500).json({ error: 'Internal server error deleting call history record.' });
  }
};

// Clear All Call History for current user
export const clearCallHistory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    // Filter out user's calls
    const idsToDelete = localDb.callHistories
      .filter(c => c.callerId === user.id || c.receiverId === user.id)
      .map(c => c.id);

    localDb.callHistories = localDb.callHistories.filter(
      c => c.callerId !== user.id && c.receiverId !== user.id
    );

    if (idsToDelete.length > 0) {
      localDb.save();

      if (isConnectedToMongo) {
        try {
          await CallHistory.deleteMany({ id: { $in: idsToDelete } });
        } catch (mongoErr) {
          console.error('Failed to sync CallHistory clear to MongoDB:', mongoErr);
        }
      }
    }

    return res.status(200).json({ message: 'All call history cleared successfully.' });
  } catch (err) {
    console.error('Clear call history error:', err);
    return res.status(500).json({ error: 'Internal server error clearing call history.' });
  }
};

// Log a call history record (API route or internal helper helper)
export const logCallHistory = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { receiverId, duration, type, status } = req.body;
    if (!receiverId || !type || !status) {
      return res.status(400).json({ error: 'Missing required fields: receiverId, type, status' });
    }

    const newCall: CallHistoryDoc = {
      id: 'call_' + Math.random().toString(36).substr(2, 9),
      callerId: user.id,
      receiverId,
      duration: parseInt(duration, 10) || 0,
      type,
      status,
      createdAt: new Date().toISOString()
    };

    localDb.callHistories.push(newCall);
    localDb.save();

    if (isConnectedToMongo) {
      try {
        await CallHistory.create({
          id: newCall.id,
          callerId: newCall.callerId,
          receiverId: newCall.receiverId,
          duration: newCall.duration,
          type: newCall.type,
          status: newCall.status,
        });
      } catch (mongoErr) {
        console.error('Failed to sync call history creation to MongoDB:', mongoErr);
      }
    }

    return res.status(201).json({ call: newCall });
  } catch (err) {
    console.error('Log call history error:', err);
    return res.status(500).json({ error: 'Internal server error logging call.' });
  }
};

// Get Call Details
export const getCallDetails = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    const call = localDb.callHistories.find(c => c.id === id);
    if (!call) {
      const session = localDb.callSessions.find(s => s.id === id);
      if (!session) {
        return res.status(404).json({ error: 'Call record not found.' });
      }
      return res.status(200).json({ call: session, isActiveSession: true });
    }

    const callerUser = localDb.users.find(u => u.id === call.callerId);
    const receiverUser = localDb.users.find(u => u.id === call.receiverId);

    return res.status(200).json({
      call: {
        id: call.id,
        callerId: call.callerId,
        receiverId: call.receiverId,
        duration: call.duration,
        type: call.type,
        status: call.status,
        createdAt: call.createdAt,
        caller: callerUser ? {
          id: callerUser.id,
          username: callerUser.username,
          name: callerUser.name,
          avatarUrl: callerUser.avatarUrl
        } : null,
        receiver: receiverUser ? {
          id: receiverUser.id,
          username: receiverUser.username,
          name: receiverUser.name,
          avatarUrl: receiverUser.avatarUrl
        } : null,
      },
      isActiveSession: false
    });
  } catch (err) {
    console.error('Get call details error:', err);
    return res.status(500).json({ error: 'Internal server error fetching call details.' });
  }
};

// Create Call Session
import CallSession from '../models/CallSession.js';

export const createCallSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { type, isGroup, participants } = req.body;
    const sessionId = 'session_' + Math.random().toString(36).substr(2, 9);

    const newSession = {
      id: sessionId,
      type: type || 'video',
      isGroup: !!isGroup,
      hostId: user.id,
      participants: participants || [user.id],
      activeSpeakers: [user.id],
      raisedHands: [],
      createdAt: new Date().toISOString()
    };

    localDb.callSessions.push(newSession);
    localDb.save();

    if (isConnectedToMongo) {
      try {
        await CallSession.create({
          id: newSession.id,
          type: newSession.type,
          isGroup: newSession.isGroup,
          hostId: newSession.hostId,
          participants: newSession.participants,
          activeSpeakers: newSession.activeSpeakers,
          raisedHands: newSession.raisedHands
        });
      } catch (mongoErr) {
        console.error('Failed to sync CallSession creation to MongoDB:', mongoErr);
      }
    }

    return res.status(201).json({ session: newSession });
  } catch (err) {
    console.error('Create call session error:', err);
    return res.status(500).json({ error: 'Internal server error creating call session.' });
  }
};

// Join Call Session
export const joinCallSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    const session = localDb.callSessions.find(s => s.id === id);
    if (!session) {
      return res.status(404).json({ error: 'Call session not found.' });
    }

    if (!session.participants.includes(user.id)) {
      session.participants.push(user.id);
      localDb.save();

      if (isConnectedToMongo) {
        try {
          await CallSession.updateOne({ id }, { $addToSet: { participants: user.id } });
        } catch (mongoErr) {
          console.error('Failed to sync CallSession join to MongoDB:', mongoErr);
        }
      }
    }

    return res.status(200).json({ session });
  } catch (err) {
    console.error('Join call session error:', err);
    return res.status(500).json({ error: 'Internal server error joining call session.' });
  }
};

// Leave Call Session
export const leaveCallSession = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    const index = localDb.callSessions.findIndex(s => s.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Call session not found.' });
    }

    const session = localDb.callSessions[index];
    session.participants = session.participants.filter(p => p !== user.id);
    session.activeSpeakers = session.activeSpeakers.filter(p => p !== user.id);
    session.raisedHands = session.raisedHands.filter(p => p !== user.id);

    if (session.participants.length === 0) {
      // Remove session if empty
      localDb.callSessions.splice(index, 1);
      localDb.save();

      if (isConnectedToMongo) {
        try {
          await CallSession.deleteOne({ id });
        } catch (mongoErr) {
          console.error('Failed to sync CallSession delete to MongoDB:', mongoErr);
        }
      }
    } else {
      localDb.save();

      if (isConnectedToMongo) {
        try {
          await CallSession.updateOne({ id }, {
            $set: {
              participants: session.participants,
              activeSpeakers: session.activeSpeakers,
              raisedHands: session.raisedHands
            }
          });
        } catch (mongoErr) {
          console.error('Failed to sync CallSession leave to MongoDB:', mongoErr);
        }
      }
    }

    return res.status(200).json({ message: 'Left call session successfully.' });
  } catch (err) {
    console.error('Leave call session error:', err);
    return res.status(500).json({ error: 'Internal server error leaving call session.' });
  }
};

// Get Call Sessions
export const getCallSessions = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    // Return active group sessions or sessions where user is participant/host
    const sessions = localDb.callSessions;
    return res.status(200).json({ sessions });
  } catch (err) {
    console.error('Get call sessions error:', err);
    return res.status(500).json({ error: 'Internal server error fetching call sessions.' });
  }
};

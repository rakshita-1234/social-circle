import { Response } from 'express';
import { localDb, MessageDoc, ConversationDoc, isConnectedToMongo } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';

// Fetch all messages in a conversation, supports search & pagination for infinite scroll
export const getDirectMessages = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { otherUserId } = req.params;
    if (!otherUserId) return res.status(400).json({ error: 'Recipient userId is required.' });

    const { search, page, limit } = req.query;

    // Filter messages between current user and otherUserId
    let chat = localDb.messages.filter(
      m => (m.senderId === user.id && m.receiverId === otherUserId) ||
           (m.senderId === otherUserId && m.receiverId === user.id)
    );

    // Filter by search string if provided (case-insensitive)
    if (search) {
      const searchStr = search.toString().toLowerCase();
      chat = chat.filter(m => m.content.toLowerCase().includes(searchStr));
    }

    // Sort chronologically newest first for pagination slicing
    chat.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const p = parseInt(page as string) || 1;
    const l = parseInt(limit as string) || 30;
    const totalCount = chat.length;

    const startIndex = (p - 1) * l;
    const paginatedChat = chat.slice(startIndex, startIndex + l);

    // Return newest first so that infinite-scroll pagination is easy to manage on frontend
    return res.status(200).json({
      messages: paginatedChat,
      totalCount,
      hasMore: startIndex + l < totalCount
    });
  } catch (err) {
    console.error('Get messages error:', err);
    return res.status(500).json({ error: 'Internal server error fetching chat.' });
  }
};

// Send a direct message
export const sendMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { receiverId, content, imageUrl } = req.body;
    if (!receiverId) {
      return res.status(400).json({ error: 'Receiver user ID is required.' });
    }

    if (!content && !imageUrl) {
      return res.status(400).json({ error: 'Message cannot be completely empty.' });
    }

    const newMessage: MessageDoc = {
      id: 'msg_' + Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      receiverId,
      content: (content || '').trim(),
      imageUrl,
      isSeen: false,
      createdAt: new Date().toISOString()
    };

    // Save to Local DB array
    localDb.messages.push(newMessage);

    // Create or update conversation record
    const sortedParticipants = [user.id, receiverId].sort();
    let conversation = localDb.conversations.find(c => 
      c.participants.includes(user.id) && c.participants.includes(receiverId)
    );

    if (!conversation) {
      conversation = {
        id: 'conv_' + Math.random().toString(36).substr(2, 9),
        participants: sortedParticipants,
        lastMessageId: newMessage.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      localDb.conversations.push(conversation);
    } else {
      conversation.lastMessageId = newMessage.id;
      conversation.updatedAt = new Date().toISOString();
    }

    localDb.save();

    // Sync Message and Conversation to MongoDB if Atlas is connected
    if (isConnectedToMongo) {
      try {
        await Message.create({
          id: newMessage.id,
          senderId: newMessage.senderId,
          receiverId: newMessage.receiverId,
          content: newMessage.content,
          imageUrl: newMessage.imageUrl,
          isSeen: newMessage.isSeen,
        });

        await Conversation.updateOne(
          { id: conversation.id },
          {
            $set: {
              participants: conversation.participants,
              lastMessageId: conversation.lastMessageId,
              updatedAt: new Date()
            }
          },
          { upsert: true }
        );
      } catch (mongoErr) {
        console.error('Failed to sync message/conversation to MongoDB:', mongoErr);
      }
    }

    return res.status(201).json({
      message: 'Message sent successfully!',
      msg: newMessage
    });
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: 'Internal server error sending message.' });
  }
};

// Edit own message
export const editMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { messageId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    const msg = localDb.messages.find(m => m.id === messageId);
    if (!msg) {
      return res.status(404).json({ error: 'Message not found.' });
    }

    if (msg.senderId !== user.id) {
      return res.status(403).json({ error: 'You can only edit your own messages.' });
    }

    msg.content = content.trim();
    msg.isEdited = true;
    localDb.save();

    // Sync to MongoDB if connected
    if (isConnectedToMongo) {
      try {
        await Message.updateOne({ id: messageId }, { $set: { content: msg.content, isEdited: true } });
      } catch (mongoErr) {
        console.error('Failed to edit message in MongoDB:', mongoErr);
      }
    }

    return res.status(200).json({
      message: 'Message edited successfully!',
      msg
    });
  } catch (err) {
    console.error('Edit message error:', err);
    return res.status(500).json({ error: 'Internal server error editing message.' });
  }
};

// Delete own message
export const deleteMessage = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { messageId } = req.params;

    const msgIndex = localDb.messages.findIndex(m => m.id === messageId);
    if (msgIndex === -1) {
      return res.status(404).json({ error: 'Message not found.' });
    }

    const msg = localDb.messages[msgIndex];
    if (msg.senderId !== user.id) {
      return res.status(403).json({ error: 'You can only delete your own messages.' });
    }

    // Remove from array
    localDb.messages.splice(msgIndex, 1);

    // Handle updating the conversation lastMessageId if this was the last message
    const partnerId = msg.receiverId === user.id ? msg.senderId : msg.receiverId;
    const conversation = localDb.conversations.find(c => 
      c.participants.includes(user.id) && c.participants.includes(partnerId)
    );
    if (conversation && conversation.lastMessageId === messageId) {
      const remainingChat = localDb.messages.filter(
        m => (m.senderId === user.id && m.receiverId === partnerId) ||
             (m.senderId === partnerId && m.receiverId === user.id)
      );
      remainingChat.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      conversation.lastMessageId = remainingChat[0]?.id || undefined;
      conversation.updatedAt = new Date().toISOString();
    }

    localDb.save();

    // Sync deletion to MongoDB if connected
    if (isConnectedToMongo) {
      try {
        await Message.deleteOne({ id: messageId });
        if (conversation) {
          await Conversation.updateOne(
            { id: conversation.id },
            { $set: { lastMessageId: conversation.lastMessageId, updatedAt: new Date() } }
          );
        }
      } catch (mongoErr) {
        console.error('Failed to sync deletion to MongoDB:', mongoErr);
      }
    }

    return res.status(200).json({
      message: 'Message deleted successfully!',
      messageId
    });
  } catch (err) {
    console.error('Delete message error:', err);
    return res.status(500).json({ error: 'Internal server error deleting message.' });
  }
};

// Mark sender messages as seen
export const markAsSeen = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { senderId } = req.params;

    let updatedCount = 0;
    // Mark all unseen messages sent by senderId to current user as seen
    for (const msg of localDb.messages) {
      if (msg.senderId === senderId && msg.receiverId === user.id && !msg.isSeen) {
        msg.isSeen = true;
        updatedCount++;
      }
    }

    if (updatedCount > 0) {
      localDb.save();
      // Sync to MongoDB if connected
      if (isConnectedToMongo) {
        try {
          await Message.updateMany(
            { senderId, receiverId: user.id, isSeen: false },
            { $set: { isSeen: true } }
          );
        } catch (mongoErr) {
          console.error('Failed to sync seen receipts to MongoDB:', mongoErr);
        }
      }
    }

    return res.status(200).json({ message: 'Messages marked as seen.', updatedCount });
  } catch (err) {
    console.error('Mark as seen error:', err);
    return res.status(500).json({ error: 'Internal server error marking messages as seen.' });
  }
};

// Get the active list of conversations with the last message previews and search filter
export const getActiveChats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { search } = req.query;

    // Build the conversations list
    const partnerIds = new Set<string>();
    
    // Gather unique user IDs who have conversations/messages with current user
    for (const msg of localDb.messages) {
      if (msg.senderId === user.id) partnerIds.add(msg.receiverId);
      if (msg.receiverId === user.id) partnerIds.add(msg.senderId);
    }

    // Also gather participants from Conversation records to ensure matches with no messages yet (if any)
    for (const conv of localDb.conversations) {
      if (conv.participants.includes(user.id)) {
        conv.participants.forEach(pId => {
          if (pId !== user.id) partnerIds.add(pId);
        });
      }
    }

    let chatsList = Array.from(partnerIds).map(id => {
      const partner = localDb.users.find(u => u.id === id);
      
      // Find latest message between user and partner
      const conversation = localDb.messages.filter(
        m => (m.senderId === user.id && m.receiverId === id) || (m.senderId === id && m.receiverId === user.id)
      );
      
      conversation.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      const latestMsg = conversation[0];
      
      const unseenCount = conversation.filter(m => m.senderId === id && m.receiverId === user.id && !m.isSeen).length;

      return {
        userId: id,
        username: partner?.username || 'unknown_user',
        name: partner?.name || 'Deleted Account',
        avatarUrl: partner?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        bio: partner?.bio || '',
        lastMessage: latestMsg || null,
        unseenCount
      };
    });

    // If search is supplied, filter chats list
    if (search) {
      const searchStr = search.toString().toLowerCase();
      chatsList = chatsList.filter(c => 
        c.name.toLowerCase().includes(searchStr) ||
        c.username.toLowerCase().includes(searchStr) ||
        (c.lastMessage && c.lastMessage.content.toLowerCase().includes(searchStr))
      );
    }

    // Sort by latest message timestamp or conversation update time
    chatsList.sort((a, b) => {
      const tA = a.lastMessage ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const tB = b.lastMessage ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return tB - tA;
    });

    return res.status(200).json({ chats: chatsList });
  } catch (err) {
    console.error('Get active chats error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
};

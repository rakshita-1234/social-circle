import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { localDb } from './db.js';
import { getAllowedOrigins } from './app.js';

// Memory store of active socket connections: userId -> socketId
export const activeConnections = new Map<string, string>();

let ioInstance: SocketIOServer | null = null;

export function emitActivity(event: string, payload: any, targetUserId?: string) {
  if (!ioInstance) return;
  if (targetUserId) {
    ioInstance.to(targetUserId).emit(event, payload);
  } else {
    ioInstance.emit(event, payload);
  }
}

export function setupSocketIO(server: HTTPServer) {
  const allowedOrigins = getAllowedOrigins();
  const io = new SocketIOServer(server, {
    cors: {
      origin: allowedOrigins ?? '*',
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      ...(allowedOrigins ? { credentials: true } : {}),
    }
  });
  ioInstance = io;

  io.on('connection', (socket) => {
    // console.log('Socket connected:', socket.id);

    // Register / Join User Room
    socket.on('register', (userId: string) => {
      if (userId) {
        socket.join(userId);
        activeConnections.set(userId, socket.id);
        io.emit('user_online', userId);
        // console.log(`Registered user ${userId} to socket ${socket.id}`);
      }
    });

    socket.on('join_room', (userId: string) => {
      if (userId) {
        socket.join(userId);
        activeConnections.set(userId, socket.id);
        io.emit('user_online', userId);
        // console.log(`User ${userId} joined their room ${userId}`);
      }
    });

    // Notify online status check
    socket.on('get_online_users', () => {
      socket.emit('online_users_list', Array.from(activeConnections.keys()));
    });

    // typing indicators
    socket.on('typing_start', (data: { senderId: string; receiverId: string }) => {
      // Emit to room of receiver
      io.to(data.receiverId).emit('typing_start', { senderId: data.senderId });
      
      // Compat: emit via direct socket
      const recipientSocketId = activeConnections.get(data.receiverId);
      if (recipientSocketId) {
        socket.to(recipientSocketId).emit('typing_receive', { senderId: data.senderId });
      }
    });

    socket.on('typing_stop', (data: { senderId: string; receiverId: string }) => {
      // Emit to room of receiver
      io.to(data.receiverId).emit('typing_stop', { senderId: data.senderId });
      
      // Compat: emit via direct socket
      const recipientSocketId = activeConnections.get(data.receiverId);
      if (recipientSocketId) {
        socket.to(recipientSocketId).emit('typing_receive_stop', { senderId: data.senderId });
      }
    });

    // Send Message / Receive Message real-time trigger
    socket.on('send_message', (data: { msg: any }) => {
      const { receiverId, senderId } = data.msg;
      
      // Broadcast to receiver's room
      io.to(receiverId).emit('receive_message', data.msg);
      io.to(receiverId).emit('msg_receive', data.msg); // Compat

      // Send to other connections of sender (multi-device)
      socket.to(senderId).emit('receive_message', data.msg);
      socket.to(senderId).emit('msg_receive', data.msg); // Compat

      // Trigger Message Delivered back to sender
      io.to(senderId).emit('message_delivered', { messageId: data.msg.id, receiverId });
    });

    socket.on('new_msg', (data: { msg: any }) => {
      const { receiverId, senderId } = data.msg;
      
      // Broadcast to receiver's room
      io.to(receiverId).emit('receive_message', data.msg);
      io.to(receiverId).emit('msg_receive', data.msg); // Compat

      // Send to other connections of sender (multi-device)
      socket.to(senderId).emit('receive_message', data.msg);
      socket.to(senderId).emit('msg_receive', data.msg); // Compat

      // Trigger Message Delivered back to sender
      io.to(senderId).emit('message_delivered', { messageId: data.msg.id, receiverId });
    });

    // Read Receipt (mark message seen)
    socket.on('read_receipt', (data: { senderId: string; receiverId: string }) => {
      // Emit to sender room that receiver read their messages
      io.to(data.senderId).emit('read_receipt', { receiverId: data.receiverId });
    });

    socket.on('msg_seen', (data: { senderId: string; receiverId: string }) => {
      // Emit both confirmed signals
      io.to(data.senderId).emit('msg_seen_confirm', { receiverId: data.receiverId });
      io.to(data.senderId).emit('read_receipt', { receiverId: data.receiverId });
    });

    // WebRTC Video/Voice Calling Events
    socket.on('call-user', (data: { userToCall: string; callerId: string; callerName: string; callerAvatar: string; type: 'video' | 'voice' }) => {
      const { userToCall, callerId, callerName, callerAvatar, type } = data;
      io.to(userToCall).emit('incoming-call', {
        from: callerId,
        callerName,
        callerAvatar,
        type
      });
    });

    socket.on('accept-call', (data: { to: string }) => {
      const { to } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('accept-call', { from: fromUserId || socket.id });
    });

    socket.on('reject-call', (data: { to: string }) => {
      const { to } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('reject-call', { from: fromUserId || socket.id });
    });

    socket.on('end-call', (data: { to: string }) => {
      const { to } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('end-call', { from: fromUserId || socket.id });
    });

    socket.on('offer', (data: { to: string; offer: any }) => {
      const { to, offer } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('offer', { from: fromUserId || socket.id, offer });
    });

    socket.on('answer', (data: { to: string; answer: any }) => {
      const { to, answer } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('answer', { from: fromUserId || socket.id, answer });
    });

    socket.on('ice-candidate', (data: { to: string; candidate: any }) => {
      const { to, candidate } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('ice-candidate', { from: fromUserId || socket.id, candidate });
    });

    // Busy Status / User Busy
    socket.on('busy-user', (data: { to: string }) => {
      const { to } = data;
      let fromUserId = '';
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          fromUserId = userId;
          break;
        }
      }
      io.to(to).emit('busy-user', { from: fromUserId || socket.id });
    });

    // Group calling and WebRTC Room socket events
    socket.on('join-call', (data: { roomId: string; userId: string; name: string; avatarUrl: string; type: 'video' | 'voice' }) => {
      const { roomId, userId, name, avatarUrl, type } = data;
      const callRoomId = `call_room_${roomId}`;
      socket.join(callRoomId);
      
      // Notify other participants in the call room
      socket.to(callRoomId).emit('participant-joined', {
        userId,
        name,
        avatarUrl,
        type,
        socketId: socket.id
      });
      // console.log(`User ${userId} joined call room ${callRoomId}`);
    });

    socket.on('leave-call', (data: { roomId: string; userId: string }) => {
      const { roomId, userId } = data;
      const callRoomId = `call_room_${roomId}`;
      socket.leave(callRoomId);
      socket.to(callRoomId).emit('participant-left', { userId, socketId: socket.id });
      // console.log(`User ${userId} left call room ${callRoomId}`);
    });

    socket.on('screen-share', (data: { roomId: string; userId: string; isSharing: boolean }) => {
      const { roomId, userId, isSharing } = data;
      const callRoomId = `call_room_${roomId}`;
      socket.to(callRoomId).emit('participant-screen-share', { userId, isSharing });
    });

    socket.on('toggle-camera', (data: { roomId: string; userId: string; enabled: boolean }) => {
      const { roomId, userId, enabled } = data;
      const callRoomId = `call_room_${roomId}`;
      socket.to(callRoomId).emit('participant-toggle-camera', { userId, enabled });
    });

    socket.on('toggle-microphone', (data: { roomId: string; userId: string; enabled: boolean }) => {
      const { roomId, userId, enabled } = data;
      const callRoomId = `call_room_${roomId}`;
      socket.to(callRoomId).emit('participant-toggle-microphone', { userId, enabled });
    });

    socket.on('raise-hand', (data: { roomId: string; userId: string; raised: boolean }) => {
      const { roomId, userId, raised } = data;
      const callRoomId = `call_room_${roomId}`;
      io.to(callRoomId).emit('participant-raise-hand', { userId, raised });
    });

    socket.on('emoji-reaction', (data: { roomId: string; userId: string; emoji: string }) => {
      const { roomId, userId, emoji } = data;
      const callRoomId = `call_room_${roomId}`;
      io.to(callRoomId).emit('participant-emoji-reaction', { userId, emoji });
    });

    // ==========================================
    // LIVE STREAMING SOCKETS
    // ==========================================
    socket.on('join_live_stream', (data: { streamId: string; userId: string; username: string; userAvatar: string }) => {
      const { streamId, userId, username, userAvatar } = data;
      const roomName = `live_stream_${streamId}`;
      socket.join(roomName);

      // Increment viewer count
      const stream = localDb.liveStreams.find(s => s.id === streamId);
      if (stream) {
        stream.viewerCount = (stream.viewerCount || 0) + 1;
        localDb.save();
        io.to(roomName).emit('viewer_count_updated', { streamId, viewerCount: stream.viewerCount });
      }

      // Broadcast join event
      socket.to(roomName).emit('user_joined_live', { userId, username, userAvatar });
    });

    socket.on('leave_live_stream', (data: { streamId: string; userId: string }) => {
      const { streamId, userId } = data;
      const roomName = `live_stream_${streamId}`;
      socket.leave(roomName);

      // Decrement viewer count
      const stream = localDb.liveStreams.find(s => s.id === streamId);
      if (stream) {
        stream.viewerCount = Math.max(0, (stream.viewerCount || 1) - 1);
        localDb.save();
        io.to(roomName).emit('viewer_count_updated', { streamId, viewerCount: stream.viewerCount });
      }

      socket.to(roomName).emit('user_left_live', { userId });
    });

    socket.on('live_stream:send_message', (data: { streamId: string; comment: any }) => {
      const roomName = `live_stream_${data.streamId}`;
      io.to(roomName).emit('live_comment_received', data.comment);
    });

    socket.on('live_stream:send_reaction', (data: { streamId: string; userId: string; emoji: string }) => {
      const roomName = `live_stream_${data.streamId}`;
      io.to(roomName).emit('live_reaction_received', { userId: data.userId, emoji: data.emoji });
    });

    socket.on('live_stream:typing_start', (data: { streamId: string; username: string }) => {
      const roomName = `live_stream_${data.streamId}`;
      socket.to(roomName).emit('live_typing_start', { username: data.username });
    });

    socket.on('live_stream:typing_stop', (data: { streamId: string; username: string }) => {
      const roomName = `live_stream_${data.streamId}`;
      socket.to(roomName).emit('live_typing_stop', { username: data.username });
    });

    socket.on('live_stream:pin_comment', (data: { streamId: string; commentId: string; comment: any }) => {
      const roomName = `live_stream_${data.streamId}`;
      io.to(roomName).emit('live_comment_pinned', { commentId: data.commentId, comment: data.comment });
    });

    // ==========================================
    // AUDIO ROOM SOCKETS
    // ==========================================
    socket.on('audio_room:join', (data: { roomId: string; userId: string; username: string; userAvatar: string; role: string }) => {
      const { roomId, userId, username, userAvatar, role } = data;
      const roomName = `audio_room_${roomId}`;
      socket.join(roomName);
      socket.to(roomName).emit('audio_participant_joined', { userId, username, userAvatar, role });
    });

    socket.on('audio_room:leave', (data: { roomId: string; userId: string }) => {
      const { roomId, userId } = data;
      const roomName = `audio_room_${roomId}`;
      socket.leave(roomName);
      socket.to(roomName).emit('audio_participant_left', { userId });
    });

    socket.on('audio_room:raise_hand', (data: { roomId: string; userId: string; raised: boolean }) => {
      const roomName = `audio_room_${data.roomId}`;
      io.to(roomName).emit('audio_hand_updated', { userId: data.userId, raised: data.raised });
    });

    socket.on('audio_room:invite_speaker', (data: { roomId: string; userId: string; hostId: string }) => {
      const targetSocketId = activeConnections.get(data.userId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('audio_speaker_invitation', { roomId: data.roomId, hostId: data.hostId });
      }
    });

    socket.on('audio_room:mute_speaker', (data: { roomId: string; userId: string; mute: boolean }) => {
      const roomName = `audio_room_${data.roomId}`;
      io.to(roomName).emit('audio_speaker_muted', { userId: data.userId, mute: data.mute });
    });

    socket.on('audio_room:send_message', (data: { roomId: string; message: any }) => {
      const roomName = `audio_room_${data.roomId}`;
      io.to(roomName).emit('audio_message_received', data.message);
    });

    socket.on('audio_room:send_reaction', (data: { roomId: string; userId: string; emoji: string }) => {
      const roomName = `audio_room_${data.roomId}`;
      io.to(roomName).emit('audio_reaction_received', { userId: data.userId, emoji: data.emoji });
    });

    // ==========================================
    // GENERAL CREATOR NOTIFICATIONS
    // ==========================================
    socket.on('creator_notification', (data: { creatorId: string; notification: any }) => {
      const targetSocketId = activeConnections.get(data.creatorId);
      if (targetSocketId) {
        io.to(targetSocketId).emit('new_creator_notification', data.notification);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      let offlineUserId: string | null = null;
      for (const [userId, socketId] of activeConnections.entries()) {
        if (socketId === socket.id) {
          offlineUserId = userId;
          activeConnections.delete(userId);
          break;
        }
      }
      if (offlineUserId) {
        io.emit('user_offline', offlineUserId);
        // console.log(`User ${offlineUserId} went offline`);
      }
    });
  });

  return io;
}

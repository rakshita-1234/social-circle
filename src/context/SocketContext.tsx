import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { Message } from '../types';

interface SocketContextType {
  socket: Socket | null;
  onlineUsers: string[]; // List of userIds currently online
  typingUsers: { [userId: string]: boolean }; // tracks who is typing to current user
  sendMessageViaSocket: (msg: Message) => void;
  sendTypingStart: (receiverId: string) => void;
  sendTypingStop: (receiverId: string) => void;
  sendSeenNotification: (senderId: string, receiverId: string) => void;
  registerMessageListener: (callback: (msg: Message) => void) => () => void;
  registerSeenListener: (callback: (data: { receiverId: string }) => void) => () => void;
  registerDeliveryListener: (callback: (data: { messageId: string; receiverId: string }) => void) => () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<{ [userId: string]: boolean }>({});
  
  const messageListenersRef = useRef<((msg: Message) => void)[]>([]);
  const seenListenersRef = useRef<((data: { receiverId: string }) => void)[]>([]);
  const deliveryListenersRef = useRef<((data: { messageId: string; receiverId: string }) => void)[]>([]);

  // Keep track of processed message IDs to maintain idempotency
  const processedMessageIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    // Only connect if user is logged in
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      setOnlineUsers([]);
      setTypingUsers({});
      return;
    }

    // Connect to same host
    const newSocket = io(window.location.origin, {
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      // Join user room & register
      newSocket.emit('register', user.id);
      newSocket.emit('join_room', user.id);
      newSocket.emit('get_online_users');
    });

    // Receive online list
    newSocket.on('online_users_list', (users: string[]) => {
      setOnlineUsers(users.filter(id => id !== user.id));
    });

    // Track online state changes
    newSocket.on('user_online', (onlineUserId: string) => {
      if (onlineUserId !== user.id) {
        setOnlineUsers(prev => prev.includes(onlineUserId) ? prev : [...prev, onlineUserId]);
      }
    });

    newSocket.on('user_offline', (offlineUserId: string) => {
      setOnlineUsers(prev => prev.filter(id => id !== offlineUserId));
      setTypingUsers(prev => {
        const copy = { ...prev };
        delete copy[offlineUserId];
        return copy;
      });
    });

    // Receive real-time typing indicators
    newSocket.on('typing_start', (data: { senderId: string }) => {
      setTypingUsers(prev => ({ ...prev, [data.senderId]: true }));
    });

    newSocket.on('typing_stop', (data: { senderId: string }) => {
      setTypingUsers(prev => ({ ...prev, [data.senderId]: false }));
    });

    newSocket.on('typing_receive', (data: { senderId: string }) => {
      setTypingUsers(prev => ({ ...prev, [data.senderId]: true }));
    });

    newSocket.on('typing_receive_stop', (data: { senderId: string }) => {
      setTypingUsers(prev => ({ ...prev, [data.senderId]: false }));
    });

    // Handle incoming messages idempotently
    const handleIncomingMessage = (msg: Message) => {
      if (processedMessageIds.current.has(msg.id)) {
        return; // Already processed
      }
      processedMessageIds.current.add(msg.id);
      
      // Notify active listeners
      messageListenersRef.current.forEach(listener => listener(msg));
    };

    // Receive direct messages
    newSocket.on('msg_receive', handleIncomingMessage);
    newSocket.on('receive_message', handleIncomingMessage);

    // Receive message seen/read receipts
    newSocket.on('msg_seen_confirm', (data: { receiverId: string }) => {
      seenListenersRef.current.forEach(listener => listener(data));
    });

    newSocket.on('read_receipt', (data: { receiverId: string }) => {
      seenListenersRef.current.forEach(listener => listener(data));
    });

    // Message delivered indicator
    newSocket.on('message_delivered', (data: { messageId: string; receiverId: string }) => {
      deliveryListenersRef.current.forEach(listener => listener(data));
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user?.id]);

  const sendMessageViaSocket = (msg: Message) => {
    if (socket) {
      processedMessageIds.current.add(msg.id); // Guard locally sent messages too
      socket.emit('send_message', { msg });
      socket.emit('new_msg', { msg }); // Compatibility fallback
    }
  };

  const sendTypingStart = (receiverId: string) => {
    if (socket && user) {
      socket.emit('typing_start', { senderId: user.id, receiverId });
    }
  };

  const sendTypingStop = (receiverId: string) => {
    if (socket && user) {
      socket.emit('typing_stop', { senderId: user.id, receiverId });
    }
  };

  const sendSeenNotification = (senderId: string, receiverId: string) => {
    if (socket) {
      socket.emit('read_receipt', { senderId, receiverId });
      socket.emit('msg_seen', { senderId, receiverId }); // Compatibility fallback
    }
  };

  const registerMessageListener = (callback: (msg: Message) => void) => {
    messageListenersRef.current.push(callback);
    return () => {
      messageListenersRef.current = messageListenersRef.current.filter(l => l !== callback);
    };
  };

  const registerSeenListener = (callback: (data: { receiverId: string }) => void) => {
    seenListenersRef.current.push(callback);
    return () => {
      seenListenersRef.current = seenListenersRef.current.filter(l => l !== callback);
    };
  };

  const registerDeliveryListener = (callback: (data: { messageId: string; receiverId: string }) => void) => {
    deliveryListenersRef.current.push(callback);
    return () => {
      deliveryListenersRef.current = deliveryListenersRef.current.filter(l => l !== callback);
    };
  };

  return (
    <SocketContext.Provider value={{
      socket,
      onlineUsers,
      typingUsers,
      sendMessageViaSocket,
      sendTypingStart,
      sendTypingStop,
      sendSeenNotification,
      registerMessageListener,
      registerSeenListener,
      registerDeliveryListener
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

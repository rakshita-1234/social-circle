import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { Message, Notification } from '../types';

export interface ActivityEvent {
  type: string;
  [key: string]: any;
}

export interface NotificationsReadEvent {
  notificationId?: string;
  all?: boolean;
}

export const emitLocalActivity = (event: string, payload: any) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sc:activity', { detail: { event, payload } }));
  }
};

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
  registerActivityListener: (callback: (data: ActivityEvent) => void) => () => void;
  registerNotificationListener: (callback: (notif: Notification) => void) => () => void;
  registerNotificationsReadListener: (callback: (data: NotificationsReadEvent) => void) => () => void;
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
  const activityListenersRef = useRef<((data: ActivityEvent) => void)[]>([]);
  const notificationListenersRef = useRef<((notif: Notification) => void)[]>([]);
  const notificationsReadListenersRef = useRef<((data: NotificationsReadEvent) => void)[]>([]);

  // Same-tab fallback event bus so sibling components stay synchronized immediately
  useEffect(() => {
    const onLocalEvent = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail) return;
      if (detail.event === 'activity_update') {
        activityListenersRef.current.forEach((l) => l(detail.payload));
      } else if (detail.event === 'notification_new') {
        notificationListenersRef.current.forEach((l) => l(detail.payload));
      } else if (detail.event === 'notifications_read') {
        notificationsReadListenersRef.current.forEach((l) => l(detail.payload));
      }
    };
    window.addEventListener('sc:activity', onLocalEvent);
    return () => window.removeEventListener('sc:activity', onLocalEvent);
  }, []);

  // Keep track of processed message IDs to maintain idempotency
  const processedMessageIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    let activeSocket: Socket | null = null;
    let cancelled = false;

    // Only connect if user is logged in
    if (!user) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      setOnlineUsers([]);
      setTypingUsers({});
      return;
    }

    const connectSocket = (socketUrl: string) => {
      if (cancelled) return;

      const newSocket = io(socketUrl, {
        transports: ['websocket', 'polling'],
      });
      activeSocket = newSocket;

      newSocket.on('connect', () => {
        // Join user room & register
        newSocket.emit('register', user.id);
        newSocket.emit('join_room', user.id);
        newSocket.emit('get_online_users');
      });

      // Receive online list
      newSocket.on('online_users_list', (users: string[]) => {
        setOnlineUsers(users.filter((id) => id !== user.id));
      });

      // Track online state changes
      newSocket.on('user_online', (onlineUserId: string) => {
        if (onlineUserId !== user.id) {
          setOnlineUsers((prev) => (prev.includes(onlineUserId) ? prev : [...prev, onlineUserId]));
        }
      });

      newSocket.on('user_offline', (offlineUserId: string) => {
        setOnlineUsers((prev) => prev.filter((id) => id !== offlineUserId));
        setTypingUsers((prev) => {
          const copy = { ...prev };
          delete copy[offlineUserId];
          return copy;
        });
      });

      // Receive real-time typing indicators
      newSocket.on('typing_start', (data: { senderId: string }) => {
        setTypingUsers((prev) => ({ ...prev, [data.senderId]: true }));
      });

      newSocket.on('typing_stop', (data: { senderId: string }) => {
        setTypingUsers((prev) => ({ ...prev, [data.senderId]: false }));
      });

      newSocket.on('typing_receive', (data: { senderId: string }) => {
        setTypingUsers((prev) => ({ ...prev, [data.senderId]: true }));
      });

      newSocket.on('typing_receive_stop', (data: { senderId: string }) => {
        setTypingUsers((prev) => ({ ...prev, [data.senderId]: false }));
      });

      // Handle incoming messages idempotently
      const handleIncomingMessage = (msg: Message) => {
        if (processedMessageIds.current.has(msg.id)) {
          return; // Already processed
        }
        processedMessageIds.current.add(msg.id);

        // Notify active listeners
        messageListenersRef.current.forEach((listener) => listener(msg));
      };

      // Receive direct messages
      newSocket.on('msg_receive', handleIncomingMessage);
      newSocket.on('receive_message', handleIncomingMessage);

      // Receive message seen/read receipts
      newSocket.on('msg_seen_confirm', (data: { receiverId: string }) => {
        seenListenersRef.current.forEach((listener) => listener(data));
      });

      newSocket.on('read_receipt', (data: { receiverId: string }) => {
        seenListenersRef.current.forEach((listener) => listener(data));
      });

      // Message delivered indicator
      newSocket.on('message_delivered', (data: { messageId: string; receiverId: string }) => {
        deliveryListenersRef.current.forEach((listener) => listener(data));
      });

      // Global live social activity updates
      newSocket.on('activity_update', (data: ActivityEvent) => {
        activityListenersRef.current.forEach((listener) => listener(data));
      });

      // Real-time notifications & read sync
      newSocket.on('notification_new', (notif: Notification) => {
        notificationListenersRef.current.forEach((listener) => listener(notif));
      });

      newSocket.on('notifications_read', (data: NotificationsReadEvent) => {
        notificationsReadListenersRef.current.forEach((listener) => listener(data));
      });

      setSocket(newSocket);
    };

    const configuredSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
    const socketDisabled = import.meta.env.VITE_DISABLE_SOCKET === 'true';

    if (socketDisabled) {
      setSocket(null);
      return;
    }

    if (configuredSocketUrl) {
      connectSocket(configuredSocketUrl.replace(/\/+$/, ''));
    } else {
      // Check whether the current backend supports persistent Socket.IO (Vercel serverless does not)
      const apiBase = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || '';
      fetch(`${apiBase}/api/health`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.realtime === false) {
            setSocket(null);
            return;
          }
          connectSocket(window.location.origin);
        })
        .catch(() => {
          // Fallback to same-origin socket connection if health check is unreachable
          connectSocket(window.location.origin);
        });
    }

    return () => {
      cancelled = true;
      if (activeSocket) {
        activeSocket.disconnect();
      }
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

  const registerActivityListener = (callback: (data: ActivityEvent) => void) => {
    activityListenersRef.current.push(callback);
    return () => {
      activityListenersRef.current = activityListenersRef.current.filter(l => l !== callback);
    };
  };

  const registerNotificationListener = (callback: (notif: Notification) => void) => {
    notificationListenersRef.current.push(callback);
    return () => {
      notificationListenersRef.current = notificationListenersRef.current.filter(l => l !== callback);
    };
  };

  const registerNotificationsReadListener = (callback: (data: NotificationsReadEvent) => void) => {
    notificationsReadListenersRef.current.push(callback);
    return () => {
      notificationsReadListenersRef.current = notificationsReadListenersRef.current.filter(l => l !== callback);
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
      registerDeliveryListener,
      registerActivityListener,
      registerNotificationListener,
      registerNotificationsReadListener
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

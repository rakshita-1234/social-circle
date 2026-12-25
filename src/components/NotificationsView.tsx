import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket, emitLocalActivity } from '../context/SocketContext';
import { Bell, Check, Sparkles, AlertCircle, Heart, MessageSquare, UserPlus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface NotificationsViewProps {
  onNavigateToProfile: (userId: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ onNavigateToProfile }) => {
  const { user } = useAuth();
  const { registerNotificationListener, registerNotificationsReadListener } = useSocket();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/api/notifications');
      setNotifications(res.data.notifications || []);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();

      const cleanupNew = registerNotificationListener((notif) => {
        setNotifications(prev => (prev.some(n => n.id === notif.id) ? prev : [notif, ...prev]));
      });
      const cleanupRead = registerNotificationsReadListener((data) => {
        setNotifications(prev =>
          prev.map(n => (data.all || n.id === data.notificationId ? { ...n, isRead: true } : n))
        );
      });

      return () => {
        cleanupNew();
        cleanupRead();
      };
    }
  }, [user]);

  const handleMarkAllRead = async () => {
    if (notifications.length === 0 || markingAll) return;
    setMarkingAll(true);
    try {
      await axios.post('/api/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      emitLocalActivity('notifications_read', { all: true });
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    } finally {
      setMarkingAll(false);
    }
  };

  const handleMarkSingleRead = async (notificationId: string) => {
    try {
      await axios.post(`/api/notifications/${notificationId}/read`);
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n));
      emitLocalActivity('notifications_read', { notificationId });
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'like':
        return <Heart className="h-3 w-3 text-rose-500 fill-rose-500" />;
      case 'comment':
        return <MessageSquare className="h-3 w-3 text-emerald-500 fill-emerald-500/10" />;
      case 'follow':
        return <UserPlus className="h-3 w-3 text-blue-500" />;
      default:
        return <Bell className="h-3 w-3 text-amber-500" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Notifications Header Card */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-800">Activity & Alerts</h2>
            <p className="text-[11px] text-slate-400">Keep up to date with interactions on your creative circle.</p>
          </div>
        </div>

        {notifications.some(n => !n.isRead) && (
          <button
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" />
            <span>{markingAll ? 'Updating...' : 'Mark all read'}</span>
          </button>
        )}
      </div>

      {/* Notifications logs */}
      <div className="space-y-3">
        {loading ? (
          <div className="space-y-3 animate-pulse">
            {[1, 2, 3].map(n => (
              <div key={n} className="bg-white border border-slate-100 rounded-2xl p-4 flex gap-3 h-16" />
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-xs font-semibold text-slate-400 leading-normal flex flex-col items-center justify-center gap-2">
            <Sparkles className="h-6 w-6 text-emerald-500 animate-bounce" />
            <span>No alerts yet!</span>
            <p className="text-[10px] max-w-xs mt-1">When someone likes, comments, or follows you, it will show up right here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {notifications.map(noti => (
                <motion.div
                  key={noti.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  onClick={() => handleMarkSingleRead(noti.id)}
                  className={`rounded-2xl border bg-white p-4 flex items-center justify-between gap-4 transition duration-150 relative overflow-hidden ${
                    noti.isRead 
                      ? 'border-slate-100 opacity-75' 
                      : 'border-emerald-100 shadow-sm shadow-emerald-50/10'
                  }`}
                >
                  {/* Unread mark line */}
                  {!noti.isRead && (
                    <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                  )}

                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="relative shrink-0">
                      <img
                        src={noti.senderAvatar}
                        alt={noti.senderUsername}
                        className="h-9 w-9 rounded-full object-cover border border-slate-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateToProfile(noti.senderId);
                        }}
                      />
                      <div className="absolute -bottom-1 -right-1 bg-white p-0.5 rounded-full shadow-sm">
                        <div className={`p-0.5 rounded-full ${
                          noti.isRead ? 'bg-slate-100' : 'bg-emerald-50'
                        }`}>
                          {getNotificationIcon(noti.type)}
                        </div>
                      </div>
                    </div>
                    
                    <div className="min-w-0">
                      <p className="text-xs text-slate-700 leading-normal">
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            onNavigateToProfile(noti.senderId);
                          }}
                          className="font-bold text-slate-900 mr-1 hover:text-emerald-600 transition cursor-pointer"
                        >
                          @{noti.senderUsername}
                        </span>
                        {noti.message || (
                          noti.type === 'like' ? 'liked your post.' :
                          noti.type === 'comment' ? 'commented on your post.' :
                          noti.type === 'follow' ? 'started following you.' :
                          noti.type === 'mention' ? 'mentioned you.' : 'sent an alert.'
                        )}
                      </p>
                      <span className="text-[9px] text-slate-400 block mt-1">
                        {new Date(noti.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>

                  {noti.senderId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigateToProfile(noti.senderId);
                      }}
                      className="px-3 py-1 rounded-lg border border-slate-100 text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer shrink-0"
                    >
                      View Profile
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

    </div>
  );
};

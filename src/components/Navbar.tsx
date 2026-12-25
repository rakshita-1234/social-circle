import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket, emitLocalActivity } from '../context/SocketContext';
import { Search, Bell, LogOut, User as UserIcon, MessageSquare, Sparkles, CheckCheck } from 'lucide-react';
import axios from 'axios';
import { Notification, User } from '../types';

interface NavbarProps {
  onNavigate: (view: any, targetId?: string) => void;
  activeView: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigate, activeView }) => {
  const { user, logout } = useAuth();
  const { registerMessageListener, registerNotificationListener, registerNotificationsReadListener } = useSocket();

  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  
  // Notification States
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  // Chat message notification alert badge
  const [unreadChatBadge, setUnreadChatBadge] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Load notifications
  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const res = await axios.get('/api/notifications');
      const list = res.data?.notifications || [];
      setNotifications(list);
      setUnreadNotifCount(list.filter((n: Notification) => !n.isRead).length);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      
      // Fetch notifications on an interval
      const timer = setInterval(fetchNotifications, 10000);

      // Listen for socket message to toggle live chat unread alerts
      const cleanupMsg = registerMessageListener((msg) => {
        if (activeView !== 'chat' && msg.senderId !== user.id) {
          setUnreadChatBadge(true);
        }
      });

      // Listen for live new notifications immediately
      const cleanupNotif = registerNotificationListener((notif) => {
        setNotifications(prev => {
          if (prev.some(n => n.id === notif.id)) return prev;
          const next = [notif, ...prev];
          setUnreadNotifCount(next.filter(n => !n.isRead).length);
          return next;
        });
      });

      // Keep read status synced live with NotificationsView / other tabs
      const cleanupNotifRead = registerNotificationsReadListener((data) => {
        setNotifications(prev => {
          const next = prev.map(n =>
            data.all || n.id === data.notificationId ? { ...n, isRead: true } : n
          );
          setUnreadNotifCount(next.filter(n => !n.isRead).length);
          return next;
        });
      });

      return () => {
        clearInterval(timer);
        cleanupMsg();
        cleanupNotif();
        cleanupNotifRead();
      };
    }
  }, [user, activeView]);

  // Click outside handlers
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle live search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
        setSearchResults(res.data.users);
      } catch (err) {
        console.error('Search query error:', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery]);

  const handleMarkAllRead = async () => {
    try {
      await axios.post('/api/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadNotifCount(0);
      emitLocalActivity('notifications_read', { all: true });
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  const handleNotificationClick = async (notif: Notification) => {
    try {
      if (!notif.isRead) {
        await axios.post(`/api/notifications/${notif.id}/read`);
        setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
        setUnreadNotifCount(prev => Math.max(0, prev - 1));
        emitLocalActivity('notifications_read', { notificationId: notif.id });
      }
      setShowNotifDropdown(false);

      // Route depending on type
      if (notif.type === 'follow') {
        onNavigate('profile', notif.senderId);
      } else if (notif.type === 'like' || notif.type === 'comment' || notif.type === 'mention') {
        onNavigate('feed'); // takes them to feed where posts are loaded
      }
    } catch (err) {
      console.error('Failed to update notification state:', err);
    }
  };

  if (!user) return null;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-3 sm:px-6 gap-1 sm:gap-2">
        
        {/* Brand Logo */}
        <div 
          onClick={() => onNavigate('feed')} 
          className="flex items-center gap-2 cursor-pointer group shrink-0"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-200">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="hidden text-xl font-bold font-display tracking-tight text-slate-800 sm:block">
            Social<span className="text-emerald-500">Circle</span>
          </span>
        </div>

        {/* Dynamic Search Box */}
        <div ref={searchRef} className="relative flex-1 min-w-0 max-w-sm mx-1.5 sm:mx-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search people..."
              value={searchQuery}
              onFocus={() => setShowSearchDropdown(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchDropdown(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  onNavigate('search', searchQuery.trim());
                  setShowSearchDropdown(false);
                }
              }}
              className="w-full bg-slate-100/75 py-1.5 pl-9 pr-4 rounded-full text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500/15 focus:border-emerald-500 border border-transparent transition-all"
            />
          </div>

          {/* Search Dropdown */}
          {showSearchDropdown && (searchQuery.trim().length > 0 || searchResults.length > 0) && (
            <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto top-[68px] sm:top-12 sm:w-full bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 max-h-80 overflow-y-auto overscroll-contain">
              {searchResults.length === 0 ? (
                <div className="px-4 py-3 text-center text-xs font-medium text-slate-400">
                  No people found matching "{searchQuery}"
                </div>
              ) : (
                searchResults.map((searchUser) => (
                  <div
                    key={searchUser.id}
                    onClick={() => {
                      onNavigate('profile', searchUser.id);
                      setSearchQuery('');
                      setShowSearchDropdown(false);
                    }}
                    className="flex items-center gap-3 px-4 py-2 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <img
                      src={searchUser.avatarUrl}
                      alt={searchUser.name}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded-full object-cover border border-slate-100"
                    />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-800 leading-tight">{searchUser.name}</span>
                      <span className="text-[10px] text-slate-400">@{searchUser.username}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-1 sm:gap-4 shrink-0">
          
          {/* Chat Shortcut */}
          <button
            onClick={() => {
              setUnreadChatBadge(false);
              onNavigate('chat');
            }}
            aria-label="Messages"
            className={`p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition relative cursor-pointer ${
              activeView === 'chat' ? 'bg-slate-100 text-emerald-600' : ''
            }`}
          >
            <MessageSquare className="h-5.5 w-5.5" />
            {unreadChatBadge && (
              <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>

          {/* Dynamic Notification Center */}
          <div ref={notifRef} className="relative">
            <button
              onClick={() => {
                setShowNotifDropdown(!showNotifDropdown);
                if (!showNotifDropdown) {
                  fetchNotifications();
                }
              }}
              aria-label="Notifications"
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition relative cursor-pointer"
            >
              <Bell className="h-5.5 w-5.5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white leading-none ring-2 ring-white">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifDropdown && (
              <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[68px] sm:top-auto sm:mt-3 w-auto sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-50 max-h-[75vh] sm:max-h-96 flex flex-col overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2 border-b border-slate-50">
                  <span className="text-xs font-bold text-slate-800">Notifications</span>
                  {unreadNotifCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="overflow-y-auto max-h-80 divide-y divide-slate-50">
                  {notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs font-semibold text-slate-400">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`flex items-start gap-3 px-4 py-3 hover:bg-slate-50 cursor-pointer transition-colors ${
                          !notif.isRead ? 'bg-emerald-50/20' : ''
                        }`}
                      >
                        <img
                          src={notif.senderAvatar}
                          alt={notif.senderUsername}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-full object-cover border border-slate-100 mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-slate-700 leading-normal">
                            <span className="font-bold text-slate-900">@{notif.senderUsername}</span>{' '}
                            {notif.message || (
                              <>
                                {notif.type === 'like' && 'liked your post.'}
                                {notif.type === 'comment' && 'commented on your post.'}
                                {notif.type === 'follow' && 'started following you.'}
                                {notif.type === 'mention' && 'mentioned you.'}
                              </>
                            )}
                          </p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {new Date(notif.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        {!notif.isRead && (
                          <span className="h-2 w-2 rounded-full bg-emerald-500 self-center mt-1" />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Quick User Avatar Dropdown & Log out */}
          <div className="flex items-center gap-0.5 sm:gap-1 border-l border-slate-100 pl-2 sm:pl-4">
            <div 
              onClick={() => onNavigate('profile', user.id)}
              className="flex items-center gap-2 cursor-pointer hover:opacity-90 transition group"
            >
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-full object-cover border border-slate-200 ring-2 ring-transparent group-hover:ring-emerald-500/10 transition-all"
              />
              <span className="hidden text-xs font-bold text-slate-700 max-w-20 truncate sm:block">
                {user.name}
              </span>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-2 ml-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </div>

        </div>

      </div>
    </header>
  );
};

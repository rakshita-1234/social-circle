import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useCall } from '../context/CallContext';
import { 
  Send, 
  Image as ImageIcon, 
  Search, 
  Check, 
  CheckCheck, 
  Smile, 
  User as UserIcon, 
  X, 
  MessageSquare, 
  Trash2, 
  Edit3, 
  ChevronLeft, 
  Info, 
  Users, 
  Clock, 
  Calendar,
  AlertCircle,
  Phone,
  Video
} from 'lucide-react';
import { Message, ActiveChat, User } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface ChatWindowProps {
  initialUserId?: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({ initialUserId }) => {
  const { user } = useAuth();
  const { startCall } = useCall();
  const { 
    onlineUsers, 
    typingUsers, 
    sendMessageViaSocket, 
    sendTypingStart, 
    sendTypingStop, 
    sendSeenNotification,
    registerMessageListener,
    registerSeenListener,
    registerDeliveryListener
  } = useSocket();

  // Conversations (Active Chats) List states
  const [chats, setChats] = useState<ActiveChat[]>([]);
  const [selectedChat, setSelectedChat] = useState<ActiveChat | null>(null);
  const [loadingChats, setLoadingChats] = useState(true);
  const [searchChatsQuery, setSearchChatsQuery] = useState('');

  // Messages log states
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchMessagesQuery, setSearchMessagesQuery] = useState('');
  const [showMsgSearch, setShowMsgSearch] = useState(false);

  // Pagination for Infinite Scroll
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isPrepending, setIsPrepending] = useState(false);

  // Message composition states
  const [text, setText] = useState('');
  const [imageInput, setImageInput] = useState('');
  const [showImagePanel, setShowImagePanel] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  // Message Editing state
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  // New Chat Dialog & Contact Search states
  const [userQuery, setUserQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);

  // Layout states (Responsive and Sidebars)
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [mobileActiveView, setMobileActiveView] = useState<'list' | 'chat'>('list');

  // Refs for Scrolling and elements
  const messageContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const scrollHeightRef = useRef<number>(0);

  // Popular Emojis list
  const popularEmojis = ['😂', '❤️', '🔥', '👍', '👏', '🎉', '🚀', '😍', '😭', '😮', '🙏', '✨', '💯', '🤔'];

  // Beautiful visual presets for rich base64 / Unsplash image transfers
  const theStockChatImages = [
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=400&q=80', // Celebration
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=400&q=80', // Nature
    'https://images.unsplash.com/photo-1501854140801-50d01698950b?auto=format&fit=crop&w=400&q=80', // Mountains
    'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=400&q=80', // Abstract art
  ];

  // Fetch Conversations List (with search capability)
  const fetchChats = async (selectUserId?: string, searchStr = '') => {
    try {
      const url = searchStr 
        ? `/api/messages/chats?search=${encodeURIComponent(searchStr)}` 
        : '/api/messages/chats';
      const res = await axios.get(url);
      setChats(res.data.chats);
      
      if (selectUserId) {
        const found = res.data.chats.find((c: ActiveChat) => c.userId === selectUserId);
        if (found) {
          setSelectedChat(found);
        }
      }
    } catch (err) {
      console.error('Failed to load active chats:', err);
    } finally {
      setLoadingChats(false);
    }
  };

  // Fetch Messages for Selected Chat
  const fetchMessages = async (otherUserId: string, currentPage = 1, append = false, searchStr = '') => {
    if (currentPage === 1) {
      setLoadingMessages(true);
    } else {
      setLoadingMore(true);
    }

    try {
      let url = `/api/messages/chat/${otherUserId}?page=${currentPage}&limit=25`;
      if (searchStr) {
        url += `&search=${encodeURIComponent(searchStr)}`;
      }

      const res = await axios.get(url);
      const fetchedMsgs = res.data.messages; // Sorted newest first from API

      if (append) {
        // Prepend older messages
        setIsPrepending(true);
        if (messageContainerRef.current) {
          scrollHeightRef.current = messageContainerRef.current.scrollHeight;
        }
        setMessages(prev => [...prev, ...fetchedMsgs]);
      } else {
        setIsPrepending(false);
        setMessages(fetchedMsgs);
      }

      setHasMore(res.data.hasMore);
      setPage(currentPage);

      // Only mark as seen and trigger socket seen notification if we are on page 1 of active chat
      if (currentPage === 1 && !searchStr) {
        await axios.post(`/api/messages/seen/${otherUserId}`);
        sendSeenNotification(otherUserId, user!.id);
        setChats(prev => prev.map(c => c.userId === otherUserId ? { ...c, unseenCount: 0 } : c));
      }
    } catch (err) {
      console.error('Failed to load message logs:', err);
    } finally {
      setLoadingMessages(false);
      setLoadingMore(false);
    }
  };

  // Trigger search on conversations list when typing search input
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchChats(undefined, searchChatsQuery);
    }, 250);

    return () => clearTimeout(delayDebounceFn);
  }, [searchChatsQuery]);

  // Initial fetch on mount and when navigated from a profile with initialUserId
  useEffect(() => {
    fetchChats(initialUserId);
    if (initialUserId) {
      axios.get(`/api/users/profile/${initialUserId}`)
        .then((res) => {
          const target = res.data?.user;
          if (!target) return;
          setSelectedChat((prev) => {
            if (prev?.userId === target.id) return prev;
            return {
              userId: target.id,
              username: target.username,
              name: target.name,
              avatarUrl: target.avatarUrl,
              bio: target.bio,
              lastMessage: null,
              unseenCount: 0
            };
          });
          setChats((prev) => {
            if (prev.some((c) => c.userId === target.id)) return prev;
            return [{
              userId: target.id,
              username: target.username,
              name: target.name,
              avatarUrl: target.avatarUrl,
              bio: target.bio,
              lastMessage: null,
              unseenCount: 0
            }, ...prev];
          });
        })
        .catch(() => {});
    }
  }, [initialUserId]);

  // Sync messaging views on selectedChat changes
  useEffect(() => {
    if (selectedChat) {
      setPage(1);
      setSearchMessagesQuery('');
      setShowMsgSearch(false);
      fetchMessages(selectedChat.userId, 1, false);
      setMobileActiveView('chat');
    } else {
      setMessages([]);
    }
  }, [selectedChat?.userId]);

  // Infinite Scroll Hook Handler
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    // In flex-col-reverse, scrollTop is 0 at the bottom and negative toward older messages at the top
    const distanceFromTop = target.scrollHeight - target.clientHeight - Math.abs(target.scrollTop);
    if (distanceFromTop <= 30 && hasMore && !loadingMore && !loadingMessages) {
      fetchMessages(selectedChat!.userId, page + 1, true, searchMessagesQuery);
    }
  };

  // Maintain scroll position inside the message container ONLY (never scroll the whole page)
  useEffect(() => {
    const container = messageContainerRef.current;
    if (!container) return;
    if (isPrepending) {
      // Preserve visual position after older messages load above
      setIsPrepending(false);
    } else {
      // In flex-col-reverse, scrollTop = 0 is the exact bottom of the newest message with no blank space
      container.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [messages]);

  // Register Real-Time WebSocket Listeners
  useEffect(() => {
    if (!user) return;

    // Real-Time Direct Message Reception Listener
    const cleanupMsg = registerMessageListener((msg) => {
      if (selectedChat && (msg.senderId === selectedChat.userId || msg.receiverId === selectedChat.userId)) {
        // Prepend locally since messages state lists newest first
        setMessages(prev => {
          if (prev.some(m => m.id === msg.id)) return prev;
          return [msg, ...prev];
        });
        
        // Immediately trigger API to mark seen
        axios.post(`/api/messages/seen/${selectedChat.userId}`).then(() => {
          sendSeenNotification(selectedChat.userId, user.id);
        });
      } else {
        // Just refresh chats menu badges
        fetchChats(undefined, searchChatsQuery);
      }
    });

    // Real-Time Message Read Receipts Listener
    const cleanupSeen = registerSeenListener((data) => {
      if (selectedChat && data.receiverId === selectedChat.userId) {
        setMessages(prev => prev.map(m => m.senderId === user.id ? { ...m, isSeen: true } : m));
      }
    });

    // Real-Time Message Delivery Listener
    const cleanupDelivery = registerDeliveryListener((data) => {
      // Message was successfully delivered, we can optionally mark it as delivered or seen in state
    });

    return () => {
      cleanupMsg();
      cleanupSeen();
      cleanupDelivery();
    };
  }, [selectedChat?.userId, user, searchChatsQuery]);

  // Manage dynamic typing indicators state
  useEffect(() => {
    if (!selectedChat || !text.trim()) {
      if (isTyping) {
        sendTypingStop(selectedChat?.userId || '');
        setIsTyping(false);
      }
      return;
    }

    if (!isTyping) {
      sendTypingStart(selectedChat.userId);
      setIsTyping(true);
    }

    const delayDebounceFn = setTimeout(() => {
      sendTypingStop(selectedChat.userId);
      setIsTyping(false);
    }, 2000);

    return () => clearTimeout(delayDebounceFn);
  }, [text, selectedChat?.userId]);

  // Handle outside clicks to close Emoji Picker
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(e.target as Node)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Contact search for launching fresh chat logs
  useEffect(() => {
    if (!userQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/users/search?q=${encodeURIComponent(userQuery)}`);
        setSearchResults(res.data.users);
      } catch (err) {
        console.error('Chat user search failed:', err);
      }
    }, 250);

    return () => clearTimeout(delayDebounceFn);
  }, [userQuery]);

  // POST Message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChat || (!text.trim() && !imageInput.trim())) return;

    const contentText = text;
    const contentImage = imageInput;
    setText('');
    setImageInput('');
    setShowImagePanel(false);
    setShowEmojiPicker(false);

    try {
      const res = await axios.post('/api/messages/send', {
        receiverId: selectedChat.userId,
        content: contentText,
        imageUrl: contentImage || undefined
      });

      const newMsg = res.data.msg;
      
      // Add locally (at start of array because state is sorted newest first)
      setMessages(prev => [newMsg, ...prev]);
      
      // Broadcast via socket
      sendMessageViaSocket(newMsg);

      // Re-trigger chats list sorted update
      fetchChats(undefined, searchChatsQuery);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  // PUT EDIT Message
  const handleEditMessage = async (messageId: string) => {
    if (!editText.trim()) return;

    try {
      const res = await axios.put(`/api/messages/message/${messageId}`, {
        content: editText
      });

      // Update message locally
      setMessages(prev => prev.map(m => m.id === messageId ? { ...m, content: editText, isEdited: true } : m));
      setEditingMessageId(null);
      setEditText('');

      // Refresh conversations list to update previews
      fetchChats(undefined, searchChatsQuery);
    } catch (err) {
      console.error('Failed to edit message:', err);
    }
  };

  // DELETE Message
  const handleDeleteMessage = async (messageId: string) => {
    if (!window.confirm('Are you sure you want to delete this message? This cannot be undone.')) return;

    try {
      await axios.delete(`/api/messages/message/${messageId}`);

      // Filter out message locally
      setMessages(prev => prev.filter(m => m.id !== messageId));

      // Refresh conversations list
      fetchChats(undefined, searchChatsQuery);
    } catch (err) {
      console.error('Failed to delete message:', err);
    }
  };

  // Convert uploaded image file to Base64
  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageInput(reader.result);
        setShowImagePanel(true);
      }
    };
    reader.readAsDataURL(file);
  };

  // Launch Chat with a selected searched contact
  const handleStartChatWithUser = (targetUser: User) => {
    const existing = chats.find(c => c.userId === targetUser.id);
    if (existing) {
      setSelectedChat(existing);
    } else {
      const newChatObj: ActiveChat = {
        userId: targetUser.id,
        username: targetUser.username,
        name: targetUser.name,
        avatarUrl: targetUser.avatarUrl,
        bio: targetUser.bio,
        lastMessage: null,
        unseenCount: 0
      };
      setChats(prev => [newChatObj, ...prev]);
      setSelectedChat(newChatObj);
    }
    setUserQuery('');
    setSearchResults([]);
  };

  // Append emoji to text bar
  const handleEmojiClick = (emoji: string) => {
    setText(prev => prev + emoji);
  };

  // Trigger search query within the messages thread
  const handleSearchMessages = (queryStr: string) => {
    setSearchMessagesQuery(queryStr);
    fetchMessages(selectedChat!.userId, 1, false, queryStr);
  };

  if (!user) return null;

  const otherUserTyping = selectedChat ? typingUsers[selectedChat.userId] : false;

  // Extract shared images in this conversation to show in Right Sidebar
  const sharedImages = messages.filter(m => m.imageUrl).map(m => m.imageUrl!);

  return (
    <div className="flex bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-xl h-[calc(100vh-176px)] md:h-[calc(100vh-112px)] overflow-hidden transition-all duration-300 relative">
      
      {/* COLUMN 1: Conversations List (Left) */}
      <div className={`w-full lg:w-[280px] xl:w-[320px] border-r border-slate-100 dark:border-slate-800 flex flex-col h-full bg-slate-50/50 dark:bg-slate-950/40 shrink-0 transition-all duration-300 ${
        mobileActiveView === 'chat' ? 'max-lg:hidden' : 'block'
      }`}>
        
        {/* Header Title */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center text-emerald-500">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h1 className="text-base font-extrabold text-slate-800 dark:text-slate-100 tracking-tight">Messages</h1>
          </div>
          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0">
            {chats.reduce((acc, c) => acc + c.unseenCount, 0)} unread
          </span>
        </div>

        {/* Search & Launch New Contacts */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-2 shrink-0">
          
          {/* Active Chats Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchChatsQuery}
              onChange={(e) => setSearchChatsQuery(e.target.value)}
              className="w-full bg-slate-100 dark:bg-slate-800 pl-8.5 pr-4 py-1.5 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500/15 border border-transparent transition-all"
            />
          </div>

          {/* Start New Chat Contacts Input */}
          <div className="relative">
            <input
              type="text"
              placeholder="New chat: Type username..."
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/50 pl-3 pr-16 py-2 rounded-xl text-[11px] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-100 dark:border-slate-800 focus:outline-none focus:border-emerald-500 transition-all font-medium"
            />
            {userQuery.trim() ? (
              <button onClick={() => setUserQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1">
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase tracking-widest pointer-events-none whitespace-nowrap">Start</span>
            )}

            {/* searched user dropdown results overlay */}
            <AnimatePresence>
              {userQuery.trim().length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 5 }}
                  className="absolute top-10 left-0 w-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-2xl py-2.5 z-40 max-h-56 overflow-y-auto"
                >
                  <span className="px-4 py-1 text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1">Search Contacts</span>
                  {searchResults.length === 0 ? (
                    <div className="px-4 py-3 text-center text-xs text-slate-400 dark:text-slate-500 font-semibold flex items-center justify-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5" /> No contacts found
                    </div>
                  ) : (
                    searchResults.map(tUser => (
                      <div
                        key={tUser.id}
                        onClick={() => handleStartChatWithUser(tUser)}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                      >
                        <img src={tUser.avatarUrl} alt={tUser.name} className="h-8 w-8 rounded-full object-cover border border-slate-100 dark:border-slate-800" />
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate">{tUser.name}</span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 block truncate">@{tUser.username}</span>
                        </div>
                      </div>
                    ))
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Conversation Stream list items */}
        <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-100/50 dark:divide-slate-800/30">
          {loadingChats ? (
            <div className="flex flex-col gap-3 p-4">
              {[1, 2, 3, 4].map(n => (
                <div key={n} className="flex gap-3 items-center animate-pulse">
                  <div className="h-11 w-11 bg-slate-200 dark:bg-slate-800 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2 min-w-0">
                    <div className="h-3 w-1/3 bg-slate-200 dark:bg-slate-800 rounded" />
                    <div className="h-2 w-3/4 bg-slate-100 dark:bg-slate-800/50 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : chats.length === 0 ? (
            <div className="p-8 text-center text-xs font-semibold text-slate-400 dark:text-slate-500 leading-relaxed flex flex-col items-center justify-center gap-2">
              <MessageSquare className="h-8 w-8 text-slate-300 dark:text-slate-700 stroke-1" />
              <span>No conversations active. Search for users above to begin!</span>
            </div>
          ) : (
            chats.map((chat) => {
              const isSelected = selectedChat && selectedChat.userId === chat.userId;
              const isOnline = onlineUsers.includes(chat.userId);
              const typingState = typingUsers[chat.userId];

              return (
                <div
                  key={chat.userId}
                  onClick={() => { setSelectedChat(chat); setMobileActiveView('chat'); }}
                  className={`flex items-start gap-3.5 px-4.5 py-4 cursor-pointer hover:bg-slate-100/40 dark:hover:bg-slate-800/25 transition-all duration-200 relative ${
                    isSelected ? 'bg-white dark:bg-slate-800/10 border-l-4 border-emerald-500' : ''
                  }`}
                >
                  {/* User Profile and Status bubble */}
                  <div className="relative shrink-0 mt-0.5">
                    <img
                      src={chat.avatarUrl}
                      alt={chat.name}
                      referrerPolicy="no-referrer"
                      className="h-11 w-11 rounded-full object-cover border border-slate-100 dark:border-slate-800 shadow-sm"
                    />
                    {isOnline && (
                      <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 shadow-md animate-pulse" />
                    )}
                  </div>

                  {/* Previews and counters */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate pr-2">{chat.name}</span>
                      {chat.lastMessage && (
                        <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold shrink-0">
                          {new Date(chat.lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>

                    <p className={`text-[11px] truncate mt-1.5 leading-none ${
                      chat.unseenCount > 0 ? 'text-emerald-500 dark:text-emerald-400 font-bold' : 'text-slate-400 dark:text-slate-500'
                    }`}>
                      {typingState ? (
                        <span className="italic text-emerald-600 dark:text-emerald-400 font-semibold animate-pulse">is writing...</span>
                      ) : chat.lastMessage ? (
                        chat.lastMessage.imageUrl ? '📷 Shared an image' : chat.lastMessage.content
                      ) : (
                        'New Chat started'
                      )}
                    </p>
                  </div>

                  {chat.unseenCount > 0 && (
                    <span className="absolute right-4.5 top-10 h-5 min-w-5 px-1.5 rounded-full bg-emerald-500 dark:bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      {chat.unseenCount}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* COLUMN 2: Selected Chat Box (Center) */}
      <div className={`flex-1 min-w-0 flex flex-col h-full bg-white dark:bg-slate-900 transition-all duration-300 ${
        mobileActiveView === 'list' ? 'max-lg:hidden' : 'block'
      }`}>
        {selectedChat ? (
          <>
            {/* Thread Header */}
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex items-center justify-between shrink-0 z-10 relative">
              
              {/* Back & Profile details */}
              <div className="flex items-center gap-3.5 min-w-0">
                <button 
                  onClick={() => setMobileActiveView('list')}
                  aria-label="Back to conversations"
                  className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 lg:hidden cursor-pointer shrink-0 flex items-center justify-center"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <img
                  src={selectedChat.avatarUrl}
                  alt={selectedChat.name}
                  className="h-10 w-10 rounded-full object-cover border border-slate-100 dark:border-slate-800 shadow-sm shrink-0"
                />

                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate block">{selectedChat.name}</span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${onlineUsers.includes(selectedChat.userId) ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300 dark:bg-slate-700'}`} />
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold leading-none">
                      {onlineUsers.includes(selectedChat.userId) ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Utility Action Buttons */}
              <div className="flex items-center gap-2">
                
                {/* Voice Call Button */}
                <button
                  onClick={() => startCall(selectedChat.userId, 'voice')}
                  className="p-2 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                  title="Voice Call"
                >
                  <Phone className="h-4.5 w-4.5" />
                </button>

                {/* Video Call Button */}
                <button
                  onClick={() => startCall(selectedChat.userId, 'video')}
                  className="p-2 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
                  title="Video Call"
                >
                  <Video className="h-4.5 w-4.5" />
                </button>

                {/* Search in message logs toggle */}
                <button
                  onClick={() => {
                    setShowMsgSearch(!showMsgSearch);
                    if (showMsgSearch) {
                      setSearchMessagesQuery('');
                      fetchMessages(selectedChat.userId, 1, false);
                    }
                  }}
                  className={`p-2 rounded-xl transition cursor-pointer ${
                    showMsgSearch ? 'bg-slate-100 dark:bg-slate-800 text-emerald-600' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  title="Search Messages"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>

                {/* Right Sidebar toggle */}
                <button
                  onClick={() => setShowRightSidebar(!showRightSidebar)}
                  className={`p-2 rounded-xl transition cursor-pointer max-lg:hidden ${
                    showRightSidebar ? 'bg-slate-100 dark:bg-slate-800 text-emerald-600' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                  title="User Information"
                >
                  <Info className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* Message Search Sub-bar overlay */}
              <AnimatePresence>
                {showMsgSearch && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-17 left-0 w-full px-5 py-2 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 z-20 flex items-center gap-2"
                  >
                    <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <input
                      type="text"
                      placeholder="Search this conversation message log..."
                      value={searchMessagesQuery}
                      onChange={(e) => handleSearchMessages(e.target.value)}
                      className="flex-1 bg-transparent border-none text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                    />
                    {searchMessagesQuery && (
                      <button 
                        onClick={() => handleSearchMessages('')}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-semibold px-1"
                      >
                        Clear
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Conversation Log logs scroll panel */}
            <div 
              ref={messageContainerRef}
              onScroll={handleScroll}
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 gap-4 bg-slate-50/50 dark:bg-slate-950/20 flex flex-col-reverse"
            >

              {/* Other User typing indicator bubble */}
              {otherUserTyping && (
                <div className="flex justify-start pt-1">
                  <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-800/80 rounded-2xl px-4 py-3 text-xs text-slate-400 dark:text-slate-500 rounded-bl-none shadow-sm flex items-center gap-2 italic">
                    <span className="font-bold text-slate-600 dark:text-slate-300">{selectedChat.name}</span> typing
                    <span className="flex gap-1 items-center h-2">
                      <span className="h-1 w-1 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="h-1 w-1 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="h-1 w-1 bg-slate-400 dark:bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </span>
                  </div>
                </div>
              )}

              {/* Loading older pages spinner */}
              {loadingMore && (
                <div className="flex justify-center py-2 shrink-0">
                  <div className="h-4 w-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {/* Message log items */}
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-slate-500 my-auto">
                  <div className="h-12 w-12 rounded-full bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-500 dark:text-emerald-400 mb-3">
                    <Smile className="h-6 w-6" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Say Hello to {selectedChat.name}!</span>
                  <p className="text-[10px] max-w-xs mt-1 leading-normal text-slate-400 dark:text-slate-500">Send a message or a beautiful preset photo to kickstart your real-time chat.</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isSelf = msg.senderId === user.id;
                  const isEditingThis = editingMessageId === msg.id;

                  return (
                    <div 
                      key={msg.id} 
                      className={`flex group items-end gap-2 ${isSelf ? 'justify-end' : 'justify-start'}`}
                    >
                      {/* Interactive Hover Actions (Delete, Edit) for Self messages */}
                      {isSelf && !isEditingThis && (
                        <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 transition-opacity duration-150 pr-1 select-none shrink-0">
                          <button
                            onClick={() => {
                              setEditingMessageId(msg.id);
                              setEditText(msg.content);
                            }}
                            className="p-1 rounded bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                            title="Edit message"
                          >
                            <Edit3 className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="p-1 rounded bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60 text-red-400 hover:text-red-600 cursor-pointer"
                            title="Delete message"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}

                      {/* Text Bubble */}
                      <div className={`flex flex-col max-w-[70%] ${isSelf ? 'items-end' : 'items-start'}`}>
                        
                        {isEditingThis ? (
                          /* Inline Editing Panel */
                          <div className="bg-slate-100 dark:bg-slate-800 p-2.5 rounded-2xl flex flex-col gap-1.5 w-60 shadow-lg border border-slate-200 dark:border-slate-700">
                            <textarea
                              value={editText}
                              onChange={(e) => setEditText(e.target.value)}
                              rows={2}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                            />
                            <div className="flex justify-end gap-1.5">
                              <button 
                                onClick={() => setEditingMessageId(null)}
                                className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                              >
                                Cancel
                              </button>
                              <button 
                                onClick={() => handleEditMessage(msg.id)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition"
                              >
                                Save
                              </button>
                            </div>
                          </div>
                        ) : (
                          /* Message Bubble Display */
                          <div className={`p-3.5 rounded-2xl text-xs leading-relaxed transition-all shadow-sm ${
                            isSelf 
                              ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-br-none' 
                              : 'bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-none'
                          }`}>
                            {msg.imageUrl && (
                              <img
                                src={msg.imageUrl}
                                alt="Shared image"
                                className="rounded-xl max-w-full max-h-48 object-cover mb-2 border border-black/5 cursor-zoom-in"
                              />
                            )}
                            {msg.content && (
                              <p className="whitespace-pre-wrap select-text">{msg.content}</p>
                            )}
                            
                            {/* Edited indicator */}
                            {msg.isEdited && (
                              <span className="text-[8px] opacity-75 mt-0.5 block italic text-right">
                                (edited)
                              </span>
                            )}
                          </div>
                        )}

                        {/* Receipts and Timestamp footer */}
                        <div className="flex items-center gap-1 mt-1 text-[9px] text-slate-400 dark:text-slate-500 font-semibold select-none">
                          <span>
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {isSelf && !isEditingThis && (
                            msg.isSeen ? (
                              <CheckCheck className="h-3 w-3 text-emerald-500 dark:text-emerald-400" />
                            ) : (
                              <Check className="h-3 w-3 text-slate-400" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Attached image preview bar */}
            {showImagePanel && imageInput && (
              <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <img src={imageInput} alt="Attachment clip" className="h-11 w-11 rounded-xl object-cover border border-emerald-100 dark:border-emerald-900 shadow-sm" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400">Attached Media Ready</span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">Press Send to dispatch</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => { setImageInput(''); setShowImagePanel(false); }}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:text-slate-500 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Input Composer Tray */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 relative">
              
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                
                {/* Emoji Trigger */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className={`p-2 rounded-xl transition cursor-pointer ${
                      showEmojiPicker ? 'bg-slate-100 dark:bg-slate-800 text-emerald-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                    title="Insert Emojis"
                  >
                    <Smile className="h-5 w-5" />
                  </button>

                  {/* Lightweight Popover Emoji Grid */}
                  <AnimatePresence>
                    {showEmojiPicker && (
                      <motion.div 
                        ref={emojiPickerRef}
                        initial={{ opacity: 0, scale: 0.95, y: -10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -10 }}
                        className="absolute bottom-11 left-0 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-2xl p-3 z-30 w-56"
                      >
                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-1.5">Quick Emojis</span>
                        <div className="grid grid-cols-5 gap-1.5">
                          {popularEmojis.map(emoji => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => handleEmojiClick(emoji)}
                              className="text-lg hover:bg-slate-50 dark:hover:bg-slate-800 p-1.5 rounded-lg active:scale-90 transition cursor-pointer text-center"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Upload Image Trigger */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
                  title="Share Image"
                >
                  <ImageIcon className="h-5 w-5" />
                </button>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  ref={fileInputRef}
                  className="hidden"
                />

                {/* Main Composition bar */}
                <input
                  type="text"
                  placeholder="Message..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800 border border-transparent px-4 py-2 rounded-xl text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-emerald-500/15 border-transparent transition-all duration-150"
                />

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={!text.trim() && !imageInput}
                  className="p-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white disabled:opacity-40 transition-all flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

              {/* Presets Grid Panel toggler when selecting Smile */}
              {showImagePanel && !imageInput && (
                <div className="mt-3 pt-3 border-t border-slate-50 dark:border-slate-800/80 flex flex-col gap-2">
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Choose a beautiful Unsplash preset:</span>
                  <div className="flex gap-2">
                    {theStockChatImages.map((src, idx) => (
                      <img
                        key={idx}
                        src={src}
                        alt="Unsplash stock"
                        onClick={() => { setImageInput(src); }}
                        className="h-10 w-16 rounded-lg object-cover cursor-pointer hover:ring-2 hover:ring-emerald-500 transition-all shadow border border-slate-100 dark:border-slate-800"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          /* Empty Active state banner */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-slate-500 my-auto bg-slate-50/20 dark:bg-transparent">
            <div className="h-16 w-16 rounded-3xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-500 dark:text-emerald-400 mb-4 shadow-sm shadow-emerald-500/5">
              <MessageSquare className="h-7.5 w-7.5 stroke-1.5 animate-bounce" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Start live chatting</h3>
            <p className="text-xs max-w-sm mt-1.5 leading-relaxed text-slate-400 dark:text-slate-500">Select an existing thread on the left, or use the Start Chat input to search contacts and stream live DMs.</p>
          </div>
        )}
      </div>

      {/* COLUMN 3: Recipient Information Sidebar (Right) */}
      <AnimatePresence>
        {selectedChat && showRightSidebar && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="hidden lg:flex flex-col h-full border-l border-slate-100 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-950/20 shrink-0 overflow-hidden relative"
          >
            {/* Header info */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col items-center text-center shrink-0">
              <img
                src={selectedChat.avatarUrl}
                alt={selectedChat.name}
                className="h-20 w-20 rounded-full object-cover border-2 border-slate-100 dark:border-slate-800 shadow-md mb-3"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100 block truncate max-w-full">{selectedChat.name}</span>
              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold block mt-0.5">@{selectedChat.username}</span>

              {/* Follow count indicators */}
              <div className="flex items-center gap-4 mt-4 text-[11px] font-bold text-slate-600 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-800/40 px-4 py-1.5 rounded-xl">
                <div className="flex items-center gap-1">
                  <Users className="h-3 w-3 text-slate-400" />
                  <span>Contact profile</span>
                </div>
              </div>
            </div>

            {/* Recipient details panel */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              
              {/* Bio block */}
              {selectedChat.bio && (
                <div className="space-y-1.5">
                  <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Bio</span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-normal bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-3 rounded-2xl">
                    {selectedChat.bio}
                  </p>
                </div>
              )}

              {/* Shared Photos Grid */}
              <div className="space-y-2">
                <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Shared Photos ({sharedImages.length})</span>
                {sharedImages.length === 0 ? (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 italic py-2">No photos shared in this chat yet.</p>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5">
                    {sharedImages.slice(0, 9).map((src, idx) => (
                      <div key={idx} className="aspect-square rounded-xl overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
                        <img 
                          src={src} 
                          alt="Shared asset" 
                          className="h-full w-full object-cover hover:scale-110 transition duration-300"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Close sidebar footer button */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-center shrink-0">
              <button 
                onClick={() => setShowRightSidebar(false)}
                className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition tracking-wider uppercase cursor-pointer"
              >
                Hide Information
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

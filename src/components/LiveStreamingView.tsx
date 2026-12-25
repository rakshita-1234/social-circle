import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  Video, Mic, MessageSquare, Send, Heart, Flame, ThumbsUp, HelpCircle, Users, Radio,
  Sparkles, Camera, Plus, CornerDownRight, X, Volume2, ShieldAlert, Share2, Pin, Trash2,
  Lock, Globe, Music, Award, ArrowUpRight, Crown, Smile, User, Compass, Calendar
} from 'lucide-react';

interface LiveStream {
  id: string;
  hostId: string;
  username: string;
  userAvatar: string;
  title: string;
  description: string;
  category: string;
  thumbnailUrl: string;
  status: 'live' | 'ended';
  visibility: 'public' | 'followers';
  viewerCount: number;
  guests: string[];
  invitedGuests: string[];
  pinnedCommentId?: string | null;
  savedReplayUrl?: string;
  createdAt: string;
}

interface AudioRoom {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  title: string;
  privacy: 'public' | 'private';
  status: 'active' | 'ended';
  speakers: string[];
  listeners: string[];
  raisedHands: string[];
  invitedSpeakers: string[];
  mutedSpeakers: string[];
  reactions: any[];
  chat: any[];
  createdAt: string;
}

interface LiveComment {
  id: string;
  streamId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  isPinned: boolean;
  createdAt: string;
}

interface FloatReaction {
  id: string;
  emoji: string;
}

export const LiveStreamingView: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();

  // Navigation states
  const [activeTab, setActiveTab] = useState<'streams' | 'audio' | 'history'>('streams');

  // Loading & lists state
  const [loading, setLoading] = useState(false);
  const [streams, setStreams] = useState<LiveStream[]>([]);
  const [audioRooms, setAudioRooms] = useState<AudioRoom[]>([]);
  const [historyStreams, setHistoryStreams] = useState<any[]>([]);

  // Creation modal states
  const [showStreamModal, setShowStreamModal] = useState(false);
  const [showAudioModal, setShowAudioModal] = useState(false);

  // New Stream Form state
  const [streamTitle, setStreamTitle] = useState('');
  const [streamDesc, setStreamDesc] = useState('');
  const [streamCategory, setStreamCategory] = useState('Tech & Gaming');
  const [streamVisibility, setStreamVisibility] = useState<'public' | 'followers'>('public');
  const [streamThumb, setStreamThumb] = useState('https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600&auto=format&fit=crop&q=80');

  // New Audio Room Form state
  const [audioTitle, setAudioTitle] = useState('');
  const [audioPrivacy, setAudioPrivacy] = useState<'public' | 'private'>('public');

  // Active Session states
  const [activeStream, setActiveStream] = useState<LiveStream | null>(null);
  const [activeAudioRoom, setActiveAudioRoom] = useState<AudioRoom | null>(null);
  
  // Real-time Chat & Comments states
  const [comments, setComments] = useState<LiveComment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [pinnedComment, setPinnedComment] = useState<LiveComment | null>(null);

  // Floating Reactions state
  const [floatReactions, setFloatReactions] = useState<FloatReaction[]>([]);

  // Video/Mic Local Simulation states
  const [cameraOn, setCameraOn] = useState(true);
  const [micOn, setMicOn] = useState(true);

  // Multi-guest Simulation list
  const [guestsInStream, setGuestsInStream] = useState<{ id: string; name: string; avatar: string }[]>([]);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Load lists
  const loadActiveData = async () => {
    setLoading(true);
    try {
      const streamsRes = await axios.get('/api/creator/streams');
      setStreams(streamsRes.data.streams || []);

      const roomsRes = await axios.get('/api/creator/rooms');
      setAudioRooms(roomsRes.data.rooms || []);
    } catch (err) {
      console.error('Failed to load live data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await axios.get('/api/creator/streams/history');
      setHistoryStreams(res.data.history || []);
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  };

  useEffect(() => {
    loadActiveData();
  }, [activeTab]);

  // Scroll live chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  // Handle Socket listeners when entering a stream
  useEffect(() => {
    if (!socket || !activeStream) return;

    socket.emit('join_live_stream', {
      streamId: activeStream.id,
      userId: user?.id,
      username: user?.username,
      userAvatar: user?.avatarUrl
    });

    const handleViewerCount = (data: { streamId: string; viewerCount: number }) => {
      if (data.streamId === activeStream.id) {
        setActiveStream(prev => prev ? { ...prev, viewerCount: data.viewerCount } : null);
      }
    };

    const handleUserJoined = (data: { username: string }) => {
      const systemComment: LiveComment = {
        id: Math.random().toString(),
        streamId: activeStream.id,
        userId: 'system',
        username: 'System',
        userAvatar: '',
        content: `👋 @${data.username} joined the stream!`,
        isPinned: false,
        createdAt: new Date().toISOString()
      };
      setComments(prev => [...prev, systemComment]);
    };

    const handleUserLeft = (data: { userId: string }) => {
      // Clean up if guest leaves
      setGuestsInStream(prev => prev.filter(g => g.id !== data.userId));
    };

    const handleComment = (comment: any) => {
      if (!comment) return;
      setComments(prev => (prev.some(c => c.id === comment.id) ? prev : [...prev, comment]));
    };

    const handleReaction = (data: { emoji: string }) => {
      triggerFloatReaction(data.emoji);
    };

    const handlePin = (data: { comment: any }) => {
      setPinnedComment(data.comment);
    };

    socket.on('viewer_count_updated', handleViewerCount);
    socket.on('user_joined_live', handleUserJoined);
    socket.on('user_left_live', handleUserLeft);
    socket.on('live_comment_received', handleComment);
    socket.on('live_reaction_received', handleReaction);
    socket.on('live_comment_pinned', handlePin);

    return () => {
      socket.emit('leave_live_stream', { streamId: activeStream.id, userId: user?.id });
      socket.off('viewer_count_updated', handleViewerCount);
      socket.off('user_joined_live', handleUserJoined);
      socket.off('user_left_live', handleUserLeft);
      socket.off('live_comment_received', handleComment);
      socket.off('live_reaction_received', handleReaction);
      socket.off('live_comment_pinned', handlePin);
    };
  }, [socket, activeStream?.id]);

  // Audio room socket listeners
  useEffect(() => {
    if (!socket || !activeAudioRoom) return;

    socket.emit('audio_room:join', {
      roomId: activeAudioRoom.id,
      userId: user?.id,
      username: user?.username,
      userAvatar: user?.avatarUrl,
      role: activeAudioRoom.hostId === user?.id ? 'host' : 'listener'
    });

    const handleAudioParticipantJoined = (data: { userId: string; username: string; userAvatar: string; role: string }) => {
      const isSpeaker = data.role === 'speaker' || data.role === 'host';
      setActiveAudioRoom(prev => {
        if (!prev) return null;
        const list = isSpeaker ? 'speakers' : 'listeners';
        const otherList = isSpeaker ? 'listeners' : 'speakers';
        return {
          ...prev,
          [list]: Array.from(new Set([...prev[list], data.userId])),
          [otherList]: prev[otherList].filter(id => id !== data.userId)
        };
      });
    };

    const handleAudioParticipantLeft = (data: { userId: string }) => {
      setActiveAudioRoom(prev => {
        if (!prev) return null;
        return {
          ...prev,
          speakers: prev.speakers.filter(id => id !== data.userId),
          listeners: prev.listeners.filter(id => id !== data.userId),
          raisedHands: prev.raisedHands.filter(id => id !== data.userId)
        };
      });
    };

    const handleAudioHandUpdated = (data: { userId: string; raised: boolean }) => {
      setActiveAudioRoom(prev => {
        if (!prev) return null;
        const raisedHands = data.raised 
          ? Array.from(new Set([...prev.raisedHands, data.userId]))
          : prev.raisedHands.filter(id => id !== data.userId);
        return { ...prev, raisedHands };
      });
    };

    const handleReaction = (data: { emoji: string }) => {
      triggerFloatReaction(data.emoji);
    };

    const handleMessage = (data: any) => {
      const msg = data?.message ?? data;
      if (!msg) return;
      setComments(prev => (prev.some(c => c.id === msg.id) ? prev : [...prev, msg]));
    };

    socket.on('audio_participant_joined', handleAudioParticipantJoined);
    socket.on('audio_participant_left', handleAudioParticipantLeft);
    socket.on('audio_hand_updated', handleAudioHandUpdated);
    socket.on('audio_reaction_received', handleReaction);
    socket.on('audio_message_received', handleMessage);

    return () => {
      socket.emit('audio_room:leave', { roomId: activeAudioRoom.id, userId: user?.id });
      socket.off('audio_participant_joined', handleAudioParticipantJoined);
      socket.off('audio_participant_left', handleAudioParticipantLeft);
      socket.off('audio_hand_updated', handleAudioHandUpdated);
      socket.off('audio_reaction_received', handleReaction);
      socket.off('audio_message_received', handleMessage);
    };
  }, [socket, activeAudioRoom?.id]);

  // Floating Reaction triggers
  const triggerFloatReaction = (emoji: string) => {
    const id = Math.random().toString();
    setFloatReactions(prev => [...prev, { id, emoji }]);
    setTimeout(() => {
      setFloatReactions(prev => prev.filter(r => r.id !== id));
    }, 2200);
  };

  const sendLocalReaction = (emoji: string) => {
    if (activeStream && socket) {
      socket.emit('live_stream:send_reaction', { streamId: activeStream.id, userId: user?.id, emoji });
    } else if (activeAudioRoom && socket) {
      socket.emit('audio_room:send_reaction', { roomId: activeAudioRoom.id, userId: user?.id, emoji });
    }
    triggerFloatReaction(emoji);
  };

  // Start Stream POST handler
  const handleCreateStream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!streamTitle.trim()) return;

    try {
      const res = await axios.post('/api/creator/streams', {
        title: streamTitle,
        description: streamDesc,
        category: streamCategory,
        visibility: streamVisibility,
        thumbnailUrl: streamThumb
      });
      setActiveStream(res.data.stream);
      setShowStreamModal(false);
      setComments([]);
      setPinnedComment(null);
      setGuestsInStream([]);
      
      // Clean up form
      setStreamTitle('');
      setStreamDesc('');
    } catch (err) {
      console.error('Failed to start stream:', err);
    }
  };

  // End Stream Handler
  const handleEndStream = async () => {
    if (!activeStream) return;
    try {
      await axios.post(`/api/creator/streams/${activeStream.id}/end`);
      setActiveStream(null);
      loadActiveData();
    } catch (err) {
      console.error('Failed to end stream:', err);
    }
  };

  // Start Audio Room POST handler
  const handleCreateAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioTitle.trim()) return;

    try {
      const res = await axios.post('/api/creator/rooms', {
        title: audioTitle,
        privacy: audioPrivacy
      });
      setActiveAudioRoom(res.data.room);
      setShowAudioModal(false);
      setComments([]);
      setAudioTitle('');
    } catch (err) {
      console.error('Failed to create audio room:', err);
    }
  };

  // End Audio Room
  const handleEndAudio = async () => {
    if (!activeAudioRoom) return;
    try {
      await axios.post(`/api/creator/rooms/${activeAudioRoom.id}/end`);
      setActiveAudioRoom(null);
      loadActiveData();
    } catch (err) {
      console.error('Failed to end audio room:', err);
    }
  };

  // Comments submit
  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;

    const payload = { content: commentInput };
    setCommentInput('');

    if (activeStream) {
      try {
        const res = await axios.post(`/api/creator/streams/${activeStream.id}/comments`, payload);
        const createdComment = res.data.comment;
        if (socket) {
          socket.emit('live_stream:send_message', { streamId: activeStream.id, comment: createdComment });
        }
        setComments(prev => (prev.some(c => c.id === createdComment.id) ? prev : [...prev, createdComment]));
      } catch (err) {
        console.error('Failed to post live comment:', err);
      }
    } else if (activeAudioRoom) {
      try {
        const res = await axios.post(`/api/creator/rooms/${activeAudioRoom.id}/comments`, payload);
        const chatMsg = res.data.message || {
          id: Math.random().toString(),
          userId: user?.id,
          username: user?.username,
          userAvatar: user?.avatarUrl,
          content: payload.content,
          createdAt: new Date().toISOString()
        };
        if (socket) {
          socket.emit('audio_room:send_message', { roomId: activeAudioRoom.id, message: chatMsg });
        }
        setComments(prev => (prev.some(c => c.id === chatMsg.id) ? prev : [...prev, chatMsg as any]));
      } catch (err) {
        console.error('Failed to post room comment:', err);
      }
    }
  };

  // Pin comment toggling
  const handleTogglePin = async (comment: LiveComment) => {
    if (!activeStream || activeStream.hostId !== user?.id) return;
    try {
      const isAlreadyPinned = pinnedComment?.id === comment.id;
      const targetCommentId = isAlreadyPinned ? null : comment.id;

      await axios.post(`/api/creator/streams/${activeStream.id}/pin`, { commentId: targetCommentId });
      
      const updatedComment = { ...comment, isPinned: !isAlreadyPinned };

      if (socket) {
        socket.emit('live_stream:pin_comment', {
          streamId: activeStream.id,
          commentId: targetCommentId,
          comment: isAlreadyPinned ? null : updatedComment
        });
      }

      setPinnedComment(isAlreadyPinned ? null : updatedComment);
    } catch (err) {
      console.error('Failed to pin comment:', err);
    }
  };

  // Invite Simulated guest (allows verifying multiple guests grid on screen)
  const handleSimulateInviteGuest = () => {
    if (guestsInStream.length >= 3) {
      alert('Maximum guests reached for this stream simulation!');
      return;
    }
    const simulatedGuests = [
      { id: 'sim_1', name: 'Sarah Spark', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100' },
      { id: 'sim_2', name: 'David Developer', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100' },
      { id: 'sim_3', name: 'Elena Executive', avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100' }
    ];
    const nextGuest = simulatedGuests[guestsInStream.length];
    setGuestsInStream(prev => [...prev, nextGuest]);

    const systemComment: LiveComment = {
      id: Math.random().toString(),
      streamId: activeStream?.id || '',
      userId: nextGuest.id,
      username: nextGuest.name,
      userAvatar: nextGuest.avatar,
      content: `🎙️ Joined as a Guest Speaker!`,
      isPinned: false,
      createdAt: new Date().toISOString()
    };
    setComments(prev => [...prev, systemComment]);
  };

  // Report Stream
  const handleReportStream = async () => {
    if (!activeStream) return;
    try {
      await axios.post(`/api/creator/streams/${activeStream.id}/report`);
      alert('This live stream has been reported to administrators for review.');
    } catch (err) {
      console.error('Failed to report stream:', err);
    }
  };

  // Share stream link
  const handleShareStream = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('Live Stream link copied to your clipboard!');
  };

  return (
    <div id="live-studio-root" className="w-full space-y-6 pb-20">
      
      {/* 1. Main Overlay: If inside active Live Stream */}
      {activeStream && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col md:flex-row">
          
          {/* Main Simulated Video Stream Stage */}
          <div className="flex-1 relative flex flex-col justify-between p-4 bg-slate-900 border-r border-slate-800">
            {/* Float Reactions Container */}
            <div className="absolute right-4 bottom-24 w-20 h-80 pointer-events-none z-30 flex flex-col justify-end items-center overflow-hidden">
              <AnimatePresence>
                {floatReactions.map((r) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 100, scale: 0.5, x: (Math.random() - 0.5) * 40 }}
                    animate={{ opacity: [0, 1, 1, 0], y: -300, scale: [0.8, 1.4, 1.4, 0.8] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 2, ease: 'easeOut' }}
                    className="text-3xl absolute"
                  >
                    {r.emoji}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Top Stats Bar */}
            <div className="flex items-center justify-between z-20">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 bg-rose-600 text-white font-extrabold text-[10px] tracking-widest uppercase rounded-full animate-pulse flex items-center gap-1">
                  <Radio className="h-3 w-3" />
                  LIVE
                </span>
                <span className="px-3 py-1 bg-slate-800/80 backdrop-blur text-slate-300 font-bold text-[10px] uppercase rounded-full border border-slate-700/50">
                  {activeStream.category}
                </span>
                <span className="px-3 py-1 bg-black/60 backdrop-blur text-emerald-400 font-black text-[10px] rounded-full flex items-center gap-1 border border-emerald-500/10">
                  <Users className="h-3 w-3" />
                  {activeStream.viewerCount || 1} watching
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleShareStream}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
                  title="Share Stream"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  onClick={handleReportStream}
                  className="p-2 bg-slate-800 hover:bg-slate-700 text-rose-400 rounded-xl transition cursor-pointer"
                  title="Report Abuse"
                >
                  <ShieldAlert className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Video Canvas Grid (Simulates multiple guest streams) */}
            <div className="flex-1 my-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center justify-center relative">
              {/* Main Host Stream Window */}
              <div className="h-full w-full bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative flex flex-col justify-center items-center group">
                {cameraOn ? (
                  <div className="absolute inset-0 bg-gradient-to-tr from-emerald-950/20 to-teal-950/10 flex items-center justify-center">
                    {/* Simulated streaming scan lines & dynamic waves */}
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-teal-500/10 via-transparent to-transparent animate-pulse" />
                    <Video className="h-24 w-24 text-teal-400/30 animate-pulse" />
                  </div>
                ) : (
                  <div className="text-center space-y-3">
                    <img
                      src={activeStream.userAvatar}
                      alt={activeStream.username}
                      className="h-20 w-20 rounded-full mx-auto border-2 border-slate-700"
                    />
                    <p className="text-xs text-slate-400">Camera Paused</p>
                  </div>
                )}
                
                <span className="absolute bottom-3 left-3 px-2 py-1 bg-black/60 rounded text-[9px] font-bold text-white uppercase tracking-wider">
                  @{activeStream.username} (Host)
                </span>
              </div>

              {/* Guest Stream Windows */}
              {guestsInStream.map((guest) => (
                <div key={guest.id} className="h-full w-full bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative flex flex-col justify-center items-center">
                  <div className="absolute inset-0 bg-gradient-to-tr from-indigo-950/20 to-pink-950/10 flex items-center justify-center">
                    <Video className="h-16 w-16 text-indigo-400/20 animate-pulse" />
                  </div>
                  <span className="absolute bottom-3 left-3 px-2 py-1 bg-black/60 rounded text-[9px] font-bold text-white uppercase tracking-wider">
                    {guest.name}
                  </span>
                </div>
              ))}
            </div>

            {/* Bottom Stream Controls Drawer */}
            <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-2xl flex flex-wrap items-center justify-between gap-4 z-20">
              <div className="flex items-center gap-3">
                <button
                  aria-label={cameraOn ? 'Turn camera off' : 'Turn camera on'}
                  onClick={() => setCameraOn(!cameraOn)}
                  className={`p-3 rounded-xl transition cursor-pointer ${cameraOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                >
                  <Camera className="h-5 w-5" />
                </button>
                <button
                  aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}
                  onClick={() => setMicOn(!micOn)}
                  className={`p-3 rounded-xl transition cursor-pointer ${micOn ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                >
                  <Mic className="h-5 w-5" />
                </button>

                {activeStream.hostId === user?.id && (
                  <button
                    onClick={handleSimulateInviteGuest}
                    className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Invite Guest</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden md:flex flex-col text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest font-black">Streaming Title</span>
                  <span className="text-xs font-bold text-white">{activeStream.title}</span>
                </div>
                
                {activeStream.hostId === user?.id ? (
                  <button
                    onClick={handleEndStream}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-widest rounded-xl transition cursor-pointer shadow-lg shadow-rose-600/20"
                  >
                    End Stream
                  </button>
                ) : (
                  <button
                    onClick={() => setActiveStream(null)}
                    className="px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                  >
                    Leave Room
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Live Chat Sidebar */}
          <div className="w-full md:w-80 bg-slate-950 flex flex-col justify-between border-t md:border-t-0 border-slate-800">
            {/* Chat Title / Host Info */}
            <div className="p-4 border-b border-slate-800 flex items-center gap-3 bg-slate-900/50">
              <img
                src={activeStream.userAvatar}
                alt={activeStream.username}
                className="h-8 w-8 rounded-full object-cover"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white truncate">@{activeStream.username}</span>
                <span className="text-[10px] text-slate-400 line-clamp-1">{activeStream.description || 'No description provided'}</span>
              </div>
            </div>

            {/* Pinned Comment Element */}
            {pinnedComment && (
              <div className="p-3 bg-indigo-950/40 border-b border-indigo-500/20 flex items-start gap-2 text-white">
                <Pin className="h-3.5 w-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <div className="flex-1 text-[10px]">
                  <span className="font-extrabold text-indigo-400">@{pinnedComment.username}</span>
                  <p className="text-slate-300 mt-0.5 font-medium whitespace-pre-line">{pinnedComment.content}</p>
                </div>
                {activeStream.hostId === user?.id && (
                  <button onClick={() => handleTogglePin(pinnedComment)} className="text-slate-400 hover:text-white shrink-0">
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Chat Comments Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[250px] md:max-h-none">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-2.5 items-start">
                  {comment.userAvatar && (
                    <img
                      src={comment.userAvatar}
                      alt={comment.username}
                      className="h-6 w-6 rounded-full object-cover shrink-0 border border-slate-800"
                    />
                  )}
                  <div className="flex-1 min-w-0 bg-slate-900/40 border border-slate-800/30 rounded-xl p-2.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-emerald-400 truncate">@{comment.username}</span>
                      {activeStream.hostId === user?.id && comment.userId !== 'system' && (
                        <button
                          onClick={() => handleTogglePin(comment)}
                          className="text-[8px] font-bold text-slate-400 hover:text-indigo-400 flex items-center gap-0.5 transition"
                        >
                          <Pin className="h-2.5 w-2.5" />
                          <span>Pin</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1 whitespace-pre-line break-words leading-relaxed">
                      {comment.content}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Floating Action / Reactions drawer */}
            <div className="p-3 border-t border-slate-900 bg-slate-900/20 flex flex-wrap justify-between gap-1">
              {['❤️', '🔥', '😂', '😮', '👑', '💯'].map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => sendLocalReaction(emoji)}
                  className="px-2 py-1.5 bg-slate-900 hover:bg-slate-800 rounded-lg text-base transition shrink-0 cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Input Comment Form */}
            <form onSubmit={handleSendComment} className="p-4 border-t border-slate-800 flex gap-2 bg-slate-900/40">
              <input
                type="text"
                placeholder="Say something to host..."
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-900 text-white rounded-xl border border-slate-800 text-xs focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                aria-label="Send live chat message"
                className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 2. Main Overlay: If inside active Live Audio Room */}
      {activeAudioRoom && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col justify-between p-4 md:p-8">
          
          {/* Float Reactions Container */}
          <div className="absolute right-8 bottom-32 w-20 h-96 pointer-events-none z-30 flex flex-col justify-end items-center overflow-hidden">
            <AnimatePresence>
              {floatReactions.map((r) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 150, scale: 0.5, x: (Math.random() - 0.5) * 40 }}
                  animate={{ opacity: [0, 1, 1, 0], y: -350, scale: [0.8, 1.4, 1.4, 0.8] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2, ease: 'easeOut' }}
                  className="text-4xl absolute"
                >
                  {r.emoji}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Top Panel */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="px-3.5 py-1.5 bg-indigo-600 text-white font-extrabold text-[10px] tracking-wider uppercase rounded-full animate-pulse flex items-center gap-1.5 shadow-md shadow-indigo-600/15">
                <Volume2 className="h-3.5 w-3.5" />
                Live Audio Stage
              </span>
              <h2 className="text-white text-sm font-black truncate max-w-xs md:max-w-md">
                {activeAudioRoom.title}
              </h2>
            </div>

            <span className="text-[10px] font-black uppercase text-slate-400">
              Host: @{activeAudioRoom.hostName}
            </span>
          </div>

          {/* Audio Shared Stage Panel */}
          <div className="flex-1 bg-slate-900/30 border border-slate-900 rounded-3xl p-6 md:p-8 my-6 flex flex-col gap-8 overflow-y-auto">
            {/* SPEAKERS SECTION (Elevated grid) */}
            <div className="space-y-4">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5" />
                Speakers Stage
              </span>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-6">
                {/* Host */}
                <div className="flex flex-col items-center gap-2">
                  <div className="relative group">
                    <img
                      src={activeAudioRoom.hostAvatar}
                      alt={activeAudioRoom.hostName}
                      className="h-16 w-16 rounded-full object-cover border-2 border-indigo-500 shadow-md p-0.5 group-hover:scale-105 transition"
                    />
                    <span className="absolute bottom-0 right-0 bg-indigo-500 p-1 rounded-full text-white">
                      <Crown className="h-3 w-3" />
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-white truncate max-w-full">
                    {activeAudioRoom.hostName}
                  </span>
                  <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider">Host</span>
                </div>

                {/* Other speakers (Simulated or Joined) */}
                {activeAudioRoom.speakers.filter(id => id !== activeAudioRoom.hostId).map((speakerId) => (
                  <div key={speakerId} className="flex flex-col items-center gap-2">
                    <div className="relative">
                      <div className="h-16 w-16 rounded-full bg-slate-800 text-white flex items-center justify-center font-black text-lg border border-slate-700">
                        S
                      </div>
                      <span className="absolute bottom-0 right-0 bg-emerald-500 p-1 rounded-full text-white">
                        <Volume2 className="h-2.5 w-2.5" />
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-300 truncate max-w-full">
                      User {speakerId.substring(0, 4)}
                    </span>
                    <span className="text-[8px] text-slate-500 font-bold uppercase">Speaker</span>
                  </div>
                ))}
              </div>
            </div>

            {/* LISTENERS SECTION */}
            <div className="space-y-4 border-t border-slate-900/50 pt-6">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Audience ({activeAudioRoom.listeners?.length || 1})
              </span>

              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-12 gap-4">
                {activeAudioRoom.listeners.map((listenerId) => (
                  <div key={listenerId} className="flex flex-col items-center gap-1">
                    <div className="h-10 w-10 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center font-bold text-xs border border-slate-750">
                      U
                    </div>
                    <span className="text-[9px] text-slate-400 truncate max-w-full">
                      @{listenerId.substring(0, 5)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Audio Room Controls Drawer */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-3xl flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Quick floating emojis */}
            <div className="flex gap-2 bg-slate-950 p-2 rounded-2xl">
              {['👏', '🔥', '💯', '😂', '🎉', '💡'].map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => sendLocalReaction(emoji)}
                  className="px-2 py-1 text-lg hover:scale-110 transition cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Bottom main triggers */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMicOn(!micOn)}
                className={`p-3 rounded-xl transition cursor-pointer ${micOn ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                title={micOn ? 'Mute' : 'Unmute'}
              >
                <Mic className="h-5 w-5" />
              </button>

              {activeAudioRoom.hostId !== user?.id && (
                <button
                  onClick={async () => {
                    if (!user) return;
                    const isRaised = (activeAudioRoom.raisedHands || []).includes(user.id);
                    try {
                      await axios.post(`/api/creator/rooms/${activeAudioRoom.id}/raise-hand`, { raised: !isRaised });
                      if (socket) {
                        socket.emit('audio_room:raise_hand', { roomId: activeAudioRoom.id, userId: user.id, raised: !isRaised });
                      }
                    } catch (err) {
                      console.error('Failed to toggle raise hand:', err);
                    }
                  }}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-indigo-400 border border-indigo-500/10 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  ✋ {(activeAudioRoom.raisedHands || []).includes(user?.id || '') ? 'Lower Hand' : 'Raise Hand'}
                </button>
              )}

              {activeAudioRoom.hostId === user?.id ? (
                <button
                  onClick={handleEndAudio}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold uppercase tracking-widest rounded-xl transition cursor-pointer"
                >
                  End Stage
                </button>
              ) : (
                <button
                  onClick={() => setActiveAudioRoom(null)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-bold rounded-xl transition cursor-pointer"
                >
                  Leave quietly
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Header Segment */}
      <div className="bg-gradient-to-r from-emerald-950 to-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl" />
        <div className="relative">
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2.5 py-1 rounded-full flex items-center gap-1.5 w-fit">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            Live Studio Center
          </span>
          <h1 className="text-xl md:text-2xl font-black mt-3">Interactive Live Rooms</h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            Start a fully interactive Live Video Stream with multi-guest screens, comments pinning, or kickstart a collaborative Live Audio Stage.
          </p>

          {/* Controls to launch overlay creation modals */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => setShowStreamModal(true)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-600/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Video className="h-4 w-4" />
              <span>Go Live (Video)</span>
            </button>
            <button
              onClick={() => setShowAudioModal(true)}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/10 flex items-center gap-1.5 cursor-pointer"
            >
              <Mic className="h-4 w-4" />
              <span>Host Audio Room</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Tab Navigation bar */}
      <div className="flex gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('streams')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
            activeTab === 'streams' ? 'border-emerald-500 text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Active Streams
        </button>
        <button
          onClick={() => setActiveTab('audio')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
            activeTab === 'audio' ? 'border-emerald-500 text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Audio Rooms
        </button>
        <button
          onClick={() => { setActiveTab('history'); loadHistory(); }}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider border-b-2 transition cursor-pointer ${
            activeTab === 'history' ? 'border-emerald-500 text-slate-800' : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Studio History
        </button>
      </div>

      {/* 5. Tab Content Frame */}
      {loading ? (
        <div className="p-16 text-center text-slate-400 font-medium text-xs">Loading Live Spaces...</div>
      ) : (
        <div>
          {/* Active Live Video Streams list */}
          {activeTab === 'streams' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {streams.length === 0 ? (
                <div className="col-span-full bg-white p-12 text-center rounded-3xl border border-slate-100">
                  <Compass className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-xs font-bold text-slate-800">No active Live Streams</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Click the "Go Live" button above to launch your first simulated stream!</p>
                </div>
              ) : (
                streams.map((stream) => (
                  <div
                    key={stream.id}
                    onClick={() => setActiveStream(stream)}
                    className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm hover:shadow-md hover:border-emerald-500/20 transition cursor-pointer flex flex-col justify-between"
                  >
                    <div className="relative aspect-video">
                      <img src={stream.thumbnailUrl} alt={stream.title} className="w-full h-full object-cover" />
                      <span className="absolute top-3 left-3 bg-rose-600 text-white font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1 animate-pulse">
                        <Radio className="h-3 w-3" /> LIVE
                      </span>
                      <span className="absolute bottom-3 right-3 bg-black/60 backdrop-blur text-white font-black text-[9px] px-1.5 py-0.5 rounded">
                        {stream.viewerCount || 1} Viewers
                      </span>
                    </div>

                    <div className="p-4">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-500 font-bold text-[8px] uppercase rounded">
                          {stream.category}
                        </span>
                        {stream.visibility === 'followers' && (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-bold text-[8px] uppercase rounded flex items-center gap-0.5">
                            <Lock className="h-2.5 w-2.5" /> Followers Only
                          </span>
                        )}
                      </div>

                      <h3 className="text-sm font-black text-slate-800 mt-2 truncate">{stream.title}</h3>
                      <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">{stream.description}</p>

                      <div className="flex items-center gap-2 mt-4 border-t border-slate-50 pt-3">
                        <img
                          src={stream.userAvatar}
                          alt={stream.username}
                          className="h-6 w-6 rounded-full object-cover"
                        />
                        <span className="text-[10px] text-slate-500 font-bold">Hosted by @{stream.username}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Active Audio Rooms List */}
          {activeTab === 'audio' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {audioRooms.length === 0 ? (
                <div className="col-span-full bg-white p-12 text-center rounded-3xl border border-slate-100">
                  <Compass className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-xs font-bold text-slate-800">No active Audio Rooms</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Start an audio panel room to connect with peers on stage!</p>
                </div>
              ) : (
                audioRooms.map((room) => (
                  <div
                    key={room.id}
                    onClick={() => setActiveAudioRoom(room)}
                    className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm hover:shadow-md hover:border-indigo-500/20 transition cursor-pointer space-y-4"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <div className="space-y-1">
                        <span className="text-[8px] font-extrabold uppercase bg-indigo-500/10 text-indigo-700 px-2 py-0.5 rounded flex items-center gap-1 w-fit">
                          <Volume2 className="h-3 w-3" /> Audio Space
                        </span>
                        <h3 className="text-sm font-black text-slate-800 truncate">{room.title}</h3>
                      </div>
                      <span className="text-[9px] text-slate-400 uppercase font-bold">{room.privacy}</span>
                    </div>

                    <div className="flex items-center gap-2 bg-slate-50 border border-slate-100/50 p-2.5 rounded-2xl">
                      <img src={room.hostAvatar} alt={room.hostName} className="h-8 w-8 rounded-full object-cover" />
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-800">@{room.hostName}</span>
                        <span className="text-[8px] text-slate-400 uppercase">Host speaker</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 text-[10px] text-slate-500 font-bold border-t border-slate-50 pt-3">
                      <span>{room.speakers?.length || 1} Speakers</span>
                      <span>•</span>
                      <span>{room.listeners?.length || 0} Listeners</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* History stream list */}
          {activeTab === 'history' && (
            <div className="bg-white border border-slate-100 rounded-3xl shadow-sm p-5 space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Saved Stream Replays</h3>
              
              <div className="space-y-3">
                {historyStreams.map((hist) => (
                  <div
                    key={hist.id}
                    className="p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-16 bg-slate-900 rounded-lg overflow-hidden shrink-0 relative flex items-center justify-center">
                        <Radio className="h-4 w-4 text-slate-500" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold text-slate-800 truncate">{hist.title}</span>
                        <span className="text-[10px] text-slate-400">Ended • {new Date(hist.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {hist.savedReplayUrl && (
                      <a
                        href={hist.savedReplayUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 text-[10px] font-bold rounded-lg transition"
                      >
                        Play Replay
                      </a>
                    )}
                  </div>
                ))}

                {historyStreams.length === 0 && (
                  <p className="text-[11px] text-slate-400 text-center py-6">No previous live streams recorded in this studio history.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Create Live Stream Modal */}
      {showStreamModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl relative"
          >
            <button
              aria-label="Close live stream modal"
              onClick={() => setShowStreamModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest">Video Broadcast</span>
            <h2 className="text-base font-black text-slate-800 mt-1">Configure Live Stream</h2>

            <form onSubmit={handleCreateStream} className="space-y-4 mt-6">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Stream Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Creator Lounge Q&A Panel"
                  value={streamTitle}
                  onChange={(e) => setStreamTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 bg-slate-50"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Description (Optional)</label>
                <textarea
                  placeholder="Details about what you will talk about..."
                  value={streamDesc}
                  onChange={(e) => setStreamDesc(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Category</label>
                  <select
                    value={streamCategory}
                    onChange={(e) => setStreamCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 bg-slate-50"
                  >
                    <option value="Tech & Gaming">Tech & Gaming</option>
                    <option value="General Chat">General Chat</option>
                    <option value="Creative Arts">Creative Arts</option>
                    <option value="Music Stage">Music Stage</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Visibility</label>
                  <select
                    value={streamVisibility}
                    onChange={(e) => setStreamVisibility(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 bg-slate-50"
                  >
                    <option value="public">Public (Everyone)</option>
                    <option value="followers">Followers Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Stream Cover Thumbnail (URL)</label>
                <input
                  type="text"
                  value={streamThumb}
                  onChange={(e) => setStreamThumb(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 bg-slate-50 font-mono text-[10px]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-emerald-600/10 transition mt-2 cursor-pointer"
              >
                Go Live Now
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* 7. Create Audio Room Modal */}
      {showAudioModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl relative"
          >
            <button
              aria-label="Close audio room modal"
              onClick={() => setShowAudioModal(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="text-[9px] font-bold text-indigo-600 uppercase tracking-widest">Audio Room Setup</span>
            <h2 className="text-base font-black text-slate-800 mt-1">Host Audio Space</h2>

            <form onSubmit={handleCreateAudio} className="space-y-4 mt-6">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Room Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekly Tech Roundup & Chats"
                  value={audioTitle}
                  onChange={(e) => setAudioTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 bg-slate-50"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Privacy Type</label>
                <select
                  value={audioPrivacy}
                  onChange={(e) => setAudioPrivacy(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500 bg-slate-50"
                >
                  <option value="public">Public (Anyone can listen)</option>
                  <option value="private">Private (Invite only)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-indigo-600/10 transition mt-2 cursor-pointer"
              >
                Launch Stage Space
              </button>
            </form>
          </motion.div>
        </div>
      )}

    </div>
  );
};

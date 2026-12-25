import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import {
  Crown, Radio, Mic, BarChart2, DollarSign, Image as ImageIcon, Video, ShieldAlert,
  Users, Pin, Send, Heart, Play, Square, Volume2, VolumeX, Hand, HelpCircle,
  TrendingUp, Eye, Clock, Award, CheckCircle2, ChevronRight, Plus, Trash2, RefreshCw, Sparkles, Share2, UploadCloud
} from 'lucide-react';

type CreatorTab = 'analytics' | 'live' | 'audio' | 'monetization' | 'media';

export const CreatorHubView: React.FC = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState<CreatorTab>('analytics');

  // Loading and profile states
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // Live Stream States
  const [streamsList, setStreamsList] = useState<any[]>([]);
  const [isGoingLive, setIsGoingLive] = useState(false);
  const [streamForm, setStreamForm] = useState({
    title: '',
    description: '',
    category: 'Gaming',
    visibility: 'public',
    thumbnailUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=600&q=80'
  });
  const [currentStream, setCurrentStream] = useState<any>(null);
  const [isHost, setIsHost] = useState(false);
  const [streamMessages, setStreamMessages] = useState<any[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [floatingHearts, setFloatingHearts] = useState<{ id: number; left: number }[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [streamHistory, setStreamHistory] = useState<any[]>([]);

  // Audio Room States
  const [audioRoomsList, setAudioRoomsList] = useState<any[]>([]);
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);
  const [roomForm, setRoomForm] = useState({ title: '', privacy: 'public' });
  const [currentRoom, setCurrentRoom] = useState<any>(null);
  const [isRoomHost, setIsRoomHost] = useState(false);
  const [isMicrophoneMuted, setIsMicrophoneMuted] = useState(false);
  const [hasRaisedHand, setHasRaisedHand] = useState(false);
  const [isRecordingRoom, setIsRecordingRoom] = useState(false);
  const [roomParticipants, setRoomParticipants] = useState<any[]>([]);
  const [roomMessages, setRoomMessages] = useState<any[]>([]);
  const [roomHistory, setRoomHistory] = useState<any[]>([]);

  // Monetization States
  const [monetizationProfile, setMonetizationProfile] = useState<any>(null);
  const [donationForm, setDonationForm] = useState({ creatorId: '', amount: '', message: '', type: 'tip' });
  const [earningsOverview, setEarningsOverview] = useState<any>({ earnings: 0, tips: 0, donations: 0, subscribersCount: 0, history: [] });
  const [isCreatorVerified, setIsCreatorVerified] = useState(false);

  // Media Library States
  const [mediaList, setMediaList] = useState<any[]>([]);
  const [uploadForm, setUploadForm] = useState({ url: '', type: 'image', context: 'Story Media' });
  const [optimizationOption, setOptimizationOption] = useState({ mediaId: '', format: 'webp', quality: '80', width: '800' });
  const [optimizedUrl, setOptimizedUrl] = useState<string | null>(null);

  // References
  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioChatEndRef = useRef<HTMLDivElement>(null);

  // Load basic creator profile & analytics
  const fetchCreatorData = async () => {
    if (!user) return;
    try {
      setLoadingAnalytics(true);
      const analyticsRes = await axios.get('/api/creator/analytics');
      setAnalyticsData(analyticsRes.data.analytics);
      setIsCreatorVerified(analyticsRes.data.analytics?.isVerified || false);

      const profileRes = await axios.get(`/api/creator/profile/${user.id}`);
      setMonetizationProfile(profileRes.data.profile);

      const earningsRes = await axios.get('/api/creator/earnings');
      setEarningsOverview(earningsRes.data);

      const mediaRes = await axios.get('/api/creator/media');
      setMediaList(mediaRes.data.media);

      setLoadingAnalytics(false);
    } catch (err) {
      console.error('Failed to load creator analytics:', err);
      setLoadingAnalytics(false);
    }
  };

  // Fetch streams and rooms
  const fetchActiveContent = async () => {
    try {
      const streamsRes = await axios.get('/api/creator/streams');
      setStreamsList(streamsRes.data.streams);

      const roomsRes = await axios.get('/api/creator/rooms');
      setAudioRoomsList(roomsRes.data.rooms);

      const streamHistoryRes = await axios.get('/api/creator/streams/history');
      setStreamHistory(streamHistoryRes.data.history);

      const roomHistoryRes = await axios.get('/api/creator/rooms/history');
      setRoomHistory(roomHistoryRes.data.history);
    } catch (err) {
      console.error('Failed to fetch streaming content:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCreatorData();
      fetchActiveContent();
    }
  }, [user, activeTab]);

  // Scroll chat messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [streamMessages]);

  useEffect(() => {
    audioChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [roomMessages]);

  // ==========================================
  // SOCKET.IO REAL-TIME TRIGGERS
  // ==========================================
  useEffect(() => {
    if (!socket || !user) return;

    // Live Streams Listeners
    socket.on('user_joined_live', (data: any) => {
      setStreamMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          username: 'System',
          content: `${data.username} joined the live stream!`,
          isSystem: true
        }
      ]);
    });

    socket.on('user_left_live', (data: any) => {
      setStreamMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          username: 'System',
          content: `A viewer left the stream.`,
          isSystem: true
        }
      ]);
    });

    socket.on('viewer_count_updated', (data: { streamId: string; viewerCount: number }) => {
      setCurrentStream((prev: any) => {
        if (prev && prev.id === data.streamId) {
          return { ...prev, viewerCount: data.viewerCount };
        }
        return prev;
      });
    });

    socket.on('live_comment_received', (comment: any) => {
      setStreamMessages(prev => prev.some(m => m.id === comment.id) ? prev : [...prev, comment]);
    });

    socket.on('live_reaction_received', (data: { userId: string; emoji: string }) => {
      triggerHeartReaction();
    });

    socket.on('live_typing_start', (data: { username: string }) => {
      setTypingUsers(prev => prev.includes(data.username) ? prev : [...prev, data.username]);
    });

    socket.on('live_typing_stop', (data: { username: string }) => {
      setTypingUsers(prev => prev.filter(u => u !== data.username));
    });

    socket.on('live_comment_pinned', (data: { commentId: string; comment: any }) => {
      setCurrentStream((prev: any) => {
        if (prev) {
          return { ...prev, pinnedCommentId: data.commentId, pinnedComment: data.comment };
        }
        return prev;
      });
    });

    // Audio Room Listeners
    socket.on('audio_participant_joined', (data: any) => {
      setRoomParticipants(prev => {
        if (prev.some(p => p.userId === data.userId)) return prev;
        return [...prev, data];
      });
      setRoomMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          username: 'System',
          content: `${data.username} joined the room.`,
          isSystem: true
        }
      ]);
    });

    socket.on('audio_participant_left', (data: { userId: string }) => {
      setRoomParticipants(prev => prev.filter(p => p.userId !== data.userId));
    });

    socket.on('audio_hand_updated', (data: { userId: string; raised: boolean }) => {
      setRoomParticipants(prev => prev.map(p => {
        if (p.userId === data.userId) {
          return { ...p, raisedHand: data.raised };
        }
        return p;
      }));
    });

    socket.on('audio_speaker_muted', (data: { userId: string; mute: boolean }) => {
      setRoomParticipants(prev => prev.map(p => {
        if (p.userId === data.userId) {
          return { ...p, isMuted: data.mute };
        }
        return p;
      }));
    });

    socket.on('audio_message_received', (data: any) => {
      const msg = data?.message ?? data;
      setRoomMessages(prev => prev.some(m => m.id === msg.id) ? prev : [...prev, msg]);
    });

    socket.on('audio_reaction_received', (data: { userId: string; emoji: string }) => {
      // Trigger temporary screen effect
      triggerHeartReaction();
    });

    socket.on('audio_speaker_invitation', (data: { roomId: string; hostId: string }) => {
      // Alert user they've been invited as speaker
      alert('The Host invited you to speak! You are now speaking.');
      // Update local role
      setRoomParticipants(prev => prev.map(p => {
        if (p.userId === user.id) {
          return { ...p, role: 'speaker' };
        }
        return p;
      }));
    });

    return () => {
      socket.off('user_joined_live');
      socket.off('user_left_live');
      socket.off('viewer_count_updated');
      socket.off('live_comment_received');
      socket.off('live_reaction_received');
      socket.off('live_typing_start');
      socket.off('live_typing_stop');
      socket.off('live_comment_pinned');
      socket.off('audio_participant_joined');
      socket.off('audio_participant_left');
      socket.off('audio_hand_updated');
      socket.off('audio_speaker_muted');
      socket.off('audio_message_received');
      socket.off('audio_reaction_received');
      socket.off('audio_speaker_invitation');
    };
  }, [socket, user]);

  const triggerHeartReaction = () => {
    const id = Date.now();
    const left = Math.floor(Math.random() * 80) + 10;
    setFloatingHearts(prev => [...prev, { id, left }]);
    setTimeout(() => {
      setFloatingHearts(prev => prev.filter(h => h.id !== id));
    }, 2000);
  };

  // ==========================================
  // LIVE STREAM ACTION METHODS
  // ==========================================
  const startLiveStream = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/creator/streams', streamForm);
      const stream = res.data.stream;
      setCurrentStream(stream);
      setIsHost(true);
      setIsGoingLive(false);
      setStreamMessages([]);

      // Join socket room
      if (socket && user) {
        socket.emit('join_live_stream', {
          streamId: stream.id,
          userId: user.id,
          username: user.username,
          userAvatar: user.avatarUrl
        });
      }
    } catch (err) {
      alert('Failed to start live stream');
    }
  };

  const joinLiveStream = async (stream: any) => {
    try {
      const res = await axios.get(`/api/creator/streams/${stream.id}`);
      setCurrentStream(res.data.stream);
      setIsHost(false);
      setStreamMessages([]);

      // Load existing comments
      const commentsRes = await axios.get(`/api/creator/streams/${stream.id}/comments`);
      setStreamMessages(commentsRes.data.comments || []);

      if (socket && user) {
        socket.emit('join_live_stream', {
          streamId: stream.id,
          userId: user.id,
          username: user.username,
          userAvatar: user.avatarUrl
        });
      }
    } catch (err) {
      alert('Failed to join live stream');
    }
  };

  const leaveLiveStream = async () => {
    if (!currentStream || !user) return;
    if (socket) {
      socket.emit('leave_live_stream', { streamId: currentStream.id, userId: user.id });
    }
    setCurrentStream(null);
    setIsHost(false);
    fetchActiveContent();
  };

  const endLiveStream = async () => {
    if (!currentStream) return;
    if (confirm('Are you sure you want to end this live stream? This will save a replay.')) {
      try {
        await axios.post(`/api/creator/streams/${currentStream.id}/end`);
        if (socket) {
          socket.emit('leave_live_stream', { streamId: currentStream.id, userId: user!.id });
        }
        alert('Live stream ended successfully and replay was saved!');
        setCurrentStream(null);
        setIsHost(false);
        fetchActiveContent();
      } catch (err) {
        alert('Failed to end live stream');
      }
    }
  };

  const sendComment = async () => {
    if (!messageInput.trim() || !currentStream) return;
    try {
      const res = await axios.post(`/api/creator/streams/${currentStream.id}/comments`, {
        content: messageInput
      });
      if (socket) {
        socket.emit('live_stream:send_message', {
          streamId: currentStream.id,
          comment: res.data.comment
        });
      }
      setMessageInput('');
      handleTypingStop();
    } catch (err) {
      alert('Failed to post comment');
    }
  };

  const sendReaction = () => {
    if (!currentStream || !user) return;
    if (socket) {
      socket.emit('live_stream:send_reaction', {
        streamId: currentStream.id,
        userId: user.id,
        emoji: '❤️'
      });
    }
    triggerHeartReaction();
  };

  const handleTypingStart = () => {
    if (isTyping || !currentStream || !user) return;
    setIsTyping(true);
    if (socket) {
      socket.emit('live_stream:typing_start', { streamId: currentStream.id, username: user.username });
    }
  };

  const handleTypingStop = () => {
    if (!isTyping || !currentStream || !user) return;
    setIsTyping(false);
    if (socket) {
      socket.emit('live_stream:typing_stop', { streamId: currentStream.id, username: user.username });
    }
  };

  const togglePinComment = async (comment: any) => {
    if (!currentStream || !isHost) return;
    const isPinned = currentStream.pinnedCommentId === comment.id;
    const nextCommentId = isPinned ? null : comment.id;
    try {
      await axios.post(`/api/creator/streams/${currentStream.id}/pin`, {
        commentId: nextCommentId
      });
      if (socket) {
        socket.emit('live_stream:pin_comment', {
          streamId: currentStream.id,
          commentId: nextCommentId,
          comment: isPinned ? null : comment
        });
      }
    } catch (err) {
      alert('Failed to update pinned comment');
    }
  };

  const reportLive = async () => {
    if (!currentStream) return;
    try {
      await axios.post(`/api/creator/streams/${currentStream.id}/report`);
      alert('Thank you for reporting. Our moderation team has been notified.');
    } catch (err) {
      alert('Failed to send report');
    }
  };


  // ==========================================
  // AUDIO ROOM ACTION METHODS
  // ==========================================
  const startAudioRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/creator/rooms', roomForm);
      const room = res.data.room;
      setCurrentRoom(room);
      setIsRoomHost(true);
      setIsCreatingRoom(false);
      setRoomMessages([]);
      setRoomParticipants([
        {
          userId: user!.id,
          username: user!.username,
          userAvatar: user!.avatarUrl,
          role: 'host',
          isMuted: false,
          raisedHand: false
        }
      ]);

      if (socket && user) {
        socket.emit('audio_room:join', {
          roomId: room.id,
          userId: user.id,
          username: user.username,
          userAvatar: user.avatarUrl,
          role: 'host'
        });
      }
    } catch (err) {
      alert('Failed to create audio room');
    }
  };

  const joinAudioRoom = async (room: any) => {
    try {
      const res = await axios.post(`/api/creator/rooms/${room.id}/join`);
      setCurrentRoom(res.data.room);
      setIsRoomHost(res.data.room.hostId === user!.id);
      setRoomParticipants(res.data.participants || []);
      setRoomMessages([]);

      if (socket && user) {
        socket.emit('audio_room:join', {
          roomId: room.id,
          userId: user.id,
          username: user.username,
          userAvatar: user.avatarUrl,
          role: res.data.room.hostId === user.id ? 'host' : 'listener'
        });
      }
    } catch (err) {
      alert('Failed to join audio room');
    }
  };

  const leaveAudioRoom = async () => {
    if (!currentRoom || !user) return;
    try {
      await axios.post(`/api/creator/rooms/${currentRoom.id}/leave`);
      if (socket) {
        socket.emit('audio_room:leave', { roomId: currentRoom.id, userId: user.id });
      }
      setCurrentRoom(null);
      setIsRoomHost(false);
      setHasRaisedHand(false);
      fetchActiveContent();
    } catch (err) {
      alert('Failed to leave audio room cleanly');
    }
  };

  const endAudioRoom = async () => {
    if (!currentRoom) return;
    if (confirm('Are you sure you want to end this audio room? This will save a recording.')) {
      try {
        await axios.post(`/api/creator/rooms/${currentRoom.id}/end`);
        if (socket) {
          socket.emit('audio_room:leave', { roomId: currentRoom.id, userId: user!.id });
        }
        alert('Audio Room successfully ended and audio recording saved!');
        setCurrentRoom(null);
        setIsRoomHost(false);
        setHasRaisedHand(false);
        fetchActiveContent();
      } catch (err) {
        alert('Failed to end room');
      }
    }
  };

  const handleRaiseHandToggle = async () => {
    if (!currentRoom) return;
    const nextState = !hasRaisedHand;
    try {
      await axios.post(`/api/creator/rooms/${currentRoom.id}/raise-hand`, {
        raised: nextState
      });
      setHasRaisedHand(nextState);
      if (socket && user) {
        socket.emit('audio_room:raise_hand', {
          roomId: currentRoom.id,
          userId: user.id,
          raised: nextState
        });
      }
    } catch (err) {
      alert('Failed to raise hand');
    }
  };

  const hostInviteSpeaker = async (userId: string) => {
    if (!currentRoom || !isRoomHost) return;
    try {
      await axios.post(`/api/creator/rooms/${currentRoom.id}/invite-speaker`, { userId });
      if (socket && user) {
        socket.emit('audio_room:invite_speaker', {
          roomId: currentRoom.id,
          userId,
          hostId: user.id
        });
      }
      // Reload participants
      const detailsRes = await axios.get(`/api/creator/rooms/${currentRoom.id}`);
      setRoomParticipants(detailsRes.data.participants);
    } catch (err) {
      alert('Failed to invite speaker');
    }
  };

  const hostDemoteSpeaker = async (userId: string) => {
    if (!currentRoom || !isRoomHost) return;
    try {
      await axios.post(`/api/creator/rooms/${currentRoom.id}/remove-speaker`, { userId });
      // Notify speaker via general leave/join or custom speaker demote
      alert('Speaker successfully demoted back to listener.');
      // Reload participants
      const detailsRes = await axios.get(`/api/creator/rooms/${currentRoom.id}`);
      setRoomParticipants(detailsRes.data.participants);
    } catch (err) {
      alert('Failed to demote speaker');
    }
  };

  const toggleMuteSelf = async () => {
    if (!currentRoom) return;
    const nextMute = !isMicrophoneMuted;
    try {
      await axios.post(`/api/creator/rooms/${currentRoom.id}/mute-speaker`, {
        userId: user!.id,
        mute: nextMute
      });
      setIsMicrophoneMuted(nextMute);
      if (socket) {
        socket.emit('audio_room:mute_speaker', {
          roomId: currentRoom.id,
          userId: user!.id,
          mute: nextMute
        });
      }
    } catch (err) {
      alert('Failed to change mute status');
    }
  };

  const sendAudioMessage = async () => {
    if (!messageInput.trim() || !currentRoom) return;
    try {
      const res = await axios.post(`/api/creator/rooms/${currentRoom.id}/comments`, {
        content: messageInput
      });
      if (socket) {
        socket.emit('audio_room:send_message', {
          roomId: currentRoom.id,
          message: res.data.message
        });
      }
      setMessageInput('');
    } catch (err) {
      alert('Failed to send comment');
    }
  };

  const sendAudioReaction = (emoji: string) => {
    if (!currentRoom || !user) return;
    if (socket) {
      socket.emit('audio_room:send_reaction', {
        roomId: currentRoom.id,
        userId: user.id,
        emoji
      });
    }
    triggerHeartReaction();
  };

  const toggleRecording = () => {
    setIsRecordingRoom(prev => !prev);
    alert(isRecordingRoom ? 'Recording paused' : 'Room is now being recorded. High Fidelity audio capture is active!');
  };


  // ==========================================
  // MONETIZATION ACTION METHODS
  // ==========================================
  const toggleVerification = async () => {
    try {
      const res = await axios.post('/api/creator/verify');
      setIsCreatorVerified(res.data.profile.isVerified);
      alert(res.data.message);
      fetchCreatorData();
    } catch (err) {
      alert('Verification request failed');
    }
  };

  const submitTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donationForm.creatorId || !donationForm.amount) {
      alert('Please fill out all fields');
      return;
    }
    try {
      const res = await axios.post('/api/creator/donate', donationForm);
      alert(`Success! Tipped $${donationForm.amount} with message: "${donationForm.message}"`);
      setDonationForm({ creatorId: '', amount: '', message: '', type: 'tip' });
      fetchCreatorData();
    } catch (err) {
      alert('Failed to process donation payment');
    }
  };

  const subscribeToTier = async (creatorId: string, planId: string, tierName: string, price: number) => {
    if (confirm(`Do you wish to subscribe to ${tierName} for $${price}/month?`)) {
      try {
        await axios.post('/api/creator/subscribe', { creatorId, planId });
        alert(`Success! You are now subscribed to ${tierName}!`);
        fetchCreatorData();
      } catch (err) {
        alert('Failed to process subscription');
      }
    }
  };


  // ==========================================
  // MEDIA ACTION METHODS
  // ==========================================
  const uploadAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadForm.url) {
      alert('Please provide a URL');
      return;
    }
    try {
      await axios.post('/api/creator/media', uploadForm);
      alert('Asset uploaded successfully directly to Cloudinary storage buckets!');
      setUploadForm({ url: '', type: 'image', context: 'Story Media' });
      fetchCreatorData();
    } catch (err) {
      alert('Failed to upload asset');
    }
  };

  const deleteAsset = async (mediaId: string) => {
    if (confirm('Are you sure you want to permanently delete this media asset from Cloudinary?')) {
      try {
        await axios.delete(`/api/creator/media/${mediaId}`);
        alert('Asset deleted completely from CDN.');
        fetchCreatorData();
      } catch (err) {
        alert('Failed to delete asset');
      }
    }
  };

  const runOptimization = async (mediaId: string) => {
    try {
      const res = await axios.post(`/api/creator/media/${mediaId}/optimize`, {
        format: 'webp',
        quality: 'auto',
        width: 1000
      });
      setOptimizedUrl(res.data.optimizedUrl);
      alert('Media asset optimized into ultra-low-weight Modern WebP!');
    } catch (err) {
      alert('Optimization failed');
    }
  };


  // ==========================================
  // RENDER SECTIONS
  // ==========================================

  // 1. ANALYTICS / STUDIO
  const renderAnalytics = () => {
    if (loadingAnalytics || !analyticsData) {
      return (
        <div className="flex flex-col items-center justify-center py-20">
          <RefreshCw className="h-10 w-10 text-emerald-500 animate-spin mb-4" />
          <p className="text-slate-500 font-medium">Assembling Creator Studio dashboard analytics...</p>
        </div>
      );
    }

    return (
      <div className="space-y-8 animate-fade-in">
        {/* Core Quick stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Reach</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{analyticsData.views.toLocaleString()}</h3>
              <p className="text-[10px] text-emerald-500 font-semibold mt-1 flex items-center gap-0.5">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>+12.4% this week</span>
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Watch Time</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{(analyticsData.watchTime / 60).toFixed(1)} hrs</h3>
              <p className="text-[10px] text-emerald-500 font-semibold mt-1 flex items-center gap-0.5">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>+8.2% vs last month</span>
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center shrink-0">
              <Heart className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Avg Engagement</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">{analyticsData.engagement}%</h3>
              <p className="text-[10px] text-slate-400 font-semibold mt-1">Industry Average: 4.2%</p>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <DollarSign className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Est. Earnings</p>
              <h3 className="text-2xl font-bold text-slate-800 mt-1">${analyticsData.earnings.toFixed(2)}</h3>
              <p className="text-[10px] text-emerald-500 font-semibold mt-1 flex items-center gap-0.5">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>Tips & subs active</span>
              </p>
            </div>
          </div>
        </div>

        {/* Charts block */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Followers growth line */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <h4 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <span>Follower Growth (Weekly Trend)</span>
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analyticsData.followersGrowth}>
                  <defs>
                    <linearGradient id="colorGrowth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorGrowth)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Demographics bar chart */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <h4 className="text-sm font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-500" />
              <span>Audience Demographics</span>
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analyticsData.audienceDemographics} layout="vertical">
                  <XAxis type="number" stroke="#94a3b8" fontSize={10} hide />
                  <YAxis dataKey="country" type="category" stroke="#64748b" fontSize={11} tickLine={false} width={80} />
                  <Tooltip />
                  <Bar dataKey="percentage" fill="#8b5cf6" radius={[0, 8, 8, 0]} barSize={16}>
                    {analyticsData.audienceDemographics.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#8b5cf6' : index === 1 ? '#a78bfa' : '#c084fc'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Detailed Analytics lists */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stories & Reels Analytics */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <h4 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2">
              <Video className="h-4 w-4 text-rose-500" />
              <span>Reels Content Analytics</span>
            </h4>
            <div className="space-y-4">
              {analyticsData.reelAnalytics.map((reel: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3.5 bg-slate-50/70 rounded-xl hover:bg-slate-50 transition">
                  <div>
                    <h5 className="text-xs font-bold text-slate-700">{reel.title}</h5>
                    <p className="text-[10px] text-slate-400 mt-0.5">{reel.views.toLocaleString()} plays • {reel.likes} likes</p>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md">+{Math.floor(reel.views * 0.1)} followers</span>
                </div>
              ))}
            </div>
          </div>

          {/* Live streams logs */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <h4 className="text-sm font-bold text-slate-800 mb-5 flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-500" />
              <span>Live Streaming Metrics</span>
            </h4>
            <div className="space-y-4">
              {analyticsData.liveAnalytics.map((live: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-3.5 bg-slate-50/70 rounded-xl hover:bg-slate-50 transition">
                  <div>
                    <h5 className="text-xs font-bold text-slate-700">{live.title}</h5>
                    <p className="text-[10px] text-slate-400 mt-0.5">Peak Viewers: {live.peakViewers} • Duration: {live.duration} mins</p>
                  </div>
                  <span className="text-[11px] font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-md">+${live.earnings.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Best post recommendations */}
        <div className="rounded-2xl bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/10 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Best Posting Time Recommendation</h4>
              <p className="text-xs text-slate-500 mt-1">Based on when your audience is most active. Plan your stories & lives to get maximum engagement.</p>
            </div>
          </div>
          <div className="bg-white px-5 py-2.5 rounded-xl border border-slate-100 text-center shrink-0">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold block">Best Time Today</span>
            <span className="text-lg font-extrabold text-emerald-600">{analyticsData.bestPostingTime}</span>
          </div>
        </div>
      </div>
    );
  };


  // 2. LIVE STREAMS VIEW
  const renderLiveStreams = () => {
    if (currentStream) {
      // ACTIVE IMMERSIVE LIVE VIEW (Host or Viewer)
      return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in bg-slate-950 p-6 rounded-2xl text-white relative min-h-[500px]">
          {/* Floating heart animations overlay */}
          <div className="absolute inset-0 pointer-events-none z-30">
            {floatingHearts.map(heart => (
              <motion.div
                key={heart.id}
                initial={{ y: '100%', opacity: 1, scale: 0.8 }}
                animate={{ y: '-10%', opacity: 0, scale: 1.5 }}
                transition={{ duration: 1.8, ease: 'easeOut' }}
                style={{ left: `${heart.left}%`, position: 'absolute', bottom: '20px' }}
                className="text-rose-500 text-3xl"
              >
                ❤️
              </motion.div>
            ))}
          </div>

          {/* Left Column: Streaming screen & controls */}
          <div className="lg:col-span-2 space-y-4 flex flex-col justify-between">
            <div className="relative aspect-video rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center group shadow-2xl">
              {/* Decorative Moving Color Gradient representing Video stream */}
              <div className="absolute inset-0 bg-gradient-to-tr from-slate-900 via-emerald-950 to-indigo-950 animate-pulse opacity-90" />
              
              <div className="relative text-center space-y-3 z-10 p-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-600 text-white font-black text-[10px] uppercase tracking-widest rounded-full shadow animate-pulse">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  <span>LIVE</span>
                </span>
                <h3 className="text-lg font-bold text-slate-100">{currentStream.title}</h3>
                <p className="text-xs text-slate-300 max-w-sm mx-auto">{currentStream.description || 'Enjoying the stream'}</p>
                
                {/* Simulated Audio Spectrum Visualizer */}
                <div className="flex justify-center items-end gap-1 h-8 mt-4">
                  {[...Array(12)].map((_, i) => (
                    <motion.div
                      key={i}
                      animate={{ height: [12, Math.floor(Math.random() * 32) + 12, 12] }}
                      transition={{ duration: 0.6 + i * 0.1, repeat: Infinity, ease: 'easeInOut' }}
                      className="w-1 bg-emerald-500 rounded-full"
                    />
                  ))}
                </div>
              </div>

              {/* Viewer Count & Stream Title info banner */}
              <div className="absolute top-4 left-4 bg-slate-950/70 backdrop-blur-md px-3.5 py-1.5 rounded-lg border border-slate-800 flex items-center gap-2 z-20">
                <div className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
                <span className="text-xs font-bold text-white uppercase">{currentStream.viewerCount || 1} watching</span>
              </div>

              <div className="absolute top-4 right-4 bg-slate-950/70 backdrop-blur-md px-3 py-1 rounded-lg border border-slate-800 text-xs font-bold text-emerald-400 z-20">
                {currentStream.category}
              </div>

              {/* Overlay controller trigger */}
              <div className="absolute bottom-4 left-4 flex items-center gap-3 z-20">
                <img
                  src={currentStream.userAvatar}
                  alt={currentStream.username}
                  className="h-10 w-10 rounded-full object-cover border-2 border-emerald-500"
                />
                <div>
                  <p className="text-xs font-extrabold text-slate-200">@{currentStream.username}</p>
                  <p className="text-[10px] text-slate-400">Broadcaster</p>
                </div>
              </div>
            </div>

            {/* Actions Panel */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-xl">
              <div className="flex items-center gap-3">
                <button
                  onClick={sendReaction}
                  className="h-10 w-10 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 rounded-xl transition flex items-center justify-center cursor-pointer"
                  title="Send Heart reaction"
                >
                  <Heart className="h-5 w-5 fill-current" />
                </button>

                <button
                  onClick={() => alert('Stream share link copied to clipboard!')}
                  className="h-10 w-10 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition flex items-center justify-center cursor-pointer"
                  title="Share Stream"
                >
                  <Share2 className="h-5 w-5" />
                </button>

                {!isHost && (
                  <button
                    onClick={reportLive}
                    className="h-10 w-10 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl transition flex items-center justify-center cursor-pointer"
                    title="Report Stream"
                  >
                    <ShieldAlert className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3">
                {isHost ? (
                  <button
                    onClick={endLiveStream}
                    className="flex items-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    <Square className="h-4 w-4" />
                    <span>End Stream</span>
                  </button>
                ) : (
                  <button
                    onClick={leaveLiveStream}
                    className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold px-5 py-2.5 rounded-xl text-xs transition cursor-pointer"
                  >
                    <span>Leave Chat</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Live Chat comments */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between h-[450px]">
            <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
              <h4 className="text-xs font-black tracking-wider uppercase text-slate-400">Live Chat</h4>
              {typingUsers.length > 0 && (
                <span className="text-[9px] text-emerald-400 italic font-semibold">{typingUsers[0]} is typing...</span>
              )}
            </div>

            {/* Scrolling Messages container */}
            <div className="flex-1 overflow-y-auto space-y-3.5 py-4 scrollbar-thin scrollbar-thumb-slate-800">
              {/* Host pinned comment */}
              {currentStream.pinnedComment && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg flex items-start gap-2.5 relative">
                  <Pin className="h-3.5 w-3.5 text-emerald-400 absolute top-2 right-2 rotate-45" />
                  <img
                    src={currentStream.pinnedComment.userAvatar}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover"
                  />
                  <div>
                    <span className="text-[10px] font-black text-emerald-400">PINNED COMMENT</span>
                    <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">{currentStream.pinnedComment.content}</p>
                  </div>
                </div>
              )}

              {streamMessages.map((msg, index) => (
                <div key={index} className={`flex gap-2.5 text-xs ${msg.isSystem ? 'text-emerald-400 font-medium italic bg-slate-800/30 p-2 rounded-lg' : 'text-slate-300'}`}>
                  {!msg.isSystem && (
                    <img
                      src={msg.userAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=50&q=80'}
                      alt=""
                      className="h-6 w-6 rounded-full object-cover mt-0.5 shrink-0"
                    />
                  )}
                  <div className="flex-1">
                    {!msg.isSystem && (
                      <div className="flex items-center gap-1">
                        <span className="font-extrabold text-slate-200">{msg.username}</span>
                        {isHost && (
                          <button
                            onClick={() => togglePinComment(msg)}
                            className="p-0.5 text-slate-500 hover:text-emerald-400 shrink-0"
                          >
                            <Pin className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                    <p className="mt-0.5 leading-relaxed break-words">{msg.content}</p>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Input bar */}
            <div className="border-t border-slate-800 pt-3 flex items-center gap-2">
              <input
                type="text"
                placeholder="Say something nice..."
                value={messageInput}
                onChange={(e) => {
                  setMessageInput(e.target.value);
                  handleTypingStart();
                }}
                onBlur={handleTypingStop}
                onKeyDown={(e) => e.key === 'Enter' && sendComment()}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500 placeholder-slate-600 text-white"
              />
              <button
                onClick={sendComment}
                className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 w-8 rounded-lg flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8 animate-fade-in">
        {/* Header toolbar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Radio className="h-5 w-5 text-rose-500 animate-pulse" />
              <span>Interactive Live Streams</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">Join active broadcasts or go live instantly to interact with your followers.</p>
          </div>
          <button
            onClick={() => setIsGoingLive(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition shrink-0 cursor-pointer"
          >
            <Radio className="h-4 w-4" />
            <span>Go Live Instantly</span>
          </button>
        </div>

        {/* Go live modal overlay */}
        <AnimatePresence>
          {isGoingLive && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xl max-w-md w-full relative"
              >
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4">Start Live Stream Broadcaster</h4>
                <form onSubmit={startLiveStream} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Broadcast Title</label>
                    <input
                      type="text"
                      required
                      placeholder="My Epic Friday Night Stream"
                      value={streamForm.title}
                      onChange={e => setStreamForm({ ...streamForm, title: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Description</label>
                    <textarea
                      placeholder="Catching up with followers, talking about tech, design, life!"
                      value={streamForm.description}
                      onChange={e => setStreamForm({ ...streamForm, description: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700 h-20"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Category</label>
                      <select
                        value={streamForm.category}
                        onChange={e => setStreamForm({ ...streamForm, category: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-slate-600"
                      >
                        <option>Gaming</option>
                        <option>Talk Show</option>
                        <option>Just Chatting</option>
                        <option>Programming</option>
                        <option>Creative Arts</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Privacy</label>
                      <select
                        value={streamForm.visibility}
                        onChange={e => setStreamForm({ ...streamForm, visibility: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-slate-600"
                      >
                        <option value="public">Public</option>
                        <option value="followers">Followers Only</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Cover Thumbnail URL</label>
                    <input
                      type="text"
                      placeholder="https://images.unsplash.com/photo-..."
                      value={streamForm.thumbnailUrl}
                      onChange={e => setStreamForm({ ...streamForm, thumbnailUrl: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsGoingLive(false)}
                      className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Broadcaster On
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Active streams grid */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Broadcasts</span>
          {streamsList.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-2xl p-10 text-center text-slate-500 shadow-sm">
              <Radio className="h-8 w-8 text-slate-300 mx-auto mb-3" />
              <p className="text-xs font-medium">No active broadcasts right now. Be the first to go live!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {streamsList.map((stream, idx) => (
                <div key={idx} className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div className="relative aspect-video bg-slate-100 overflow-hidden">
                    <img
                      src={stream.thumbnailUrl}
                      alt={stream.title}
                      className="h-full w-full object-cover hover:scale-105 transition duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-rose-600 text-white text-[9px] font-black tracking-widest uppercase px-2 py-0.5 rounded-md flex items-center gap-1 z-10 animate-pulse">
                      <span className="h-1 w-1 bg-white rounded-full" />
                      <span>LIVE</span>
                    </span>
                    <span className="absolute bottom-3 left-3 bg-slate-950/70 text-white text-[9px] font-bold px-2 py-0.5 rounded-md z-10">
                      {stream.viewerCount} Viewers
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <div>
                      <h4 className="text-xs font-black text-slate-800 break-words line-clamp-1">{stream.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{stream.description || 'Join our stream chat!'}</p>
                    </div>

                    <div className="border-t border-slate-50 pt-3 mt-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img
                          src={stream.userAvatar}
                          alt=""
                          className="h-6 w-6 rounded-full object-cover border border-slate-100"
                        />
                        <span className="text-[10px] font-bold text-slate-600">@{stream.username}</span>
                      </div>
                      <button
                        onClick={() => joinLiveStream(stream)}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-extrabold px-3 py-1.5 rounded-lg text-[10px] transition cursor-pointer"
                      >
                        Join Stream
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* History / Replays list */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Saved Stream Replays</span>
          {streamHistory.length === 0 ? (
            <p className="text-[11px] text-slate-400 italic">No saved streaming replay archives found.</p>
          ) : (
            <div className="bg-white border border-slate-100 rounded-2xl p-4 divide-y divide-slate-50 shadow-sm">
              {streamHistory.map((h, idx) => (
                <div key={idx} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Play className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{h.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Stream ended • {new Date(h.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => alert(`Playing saved replay from CDN location: ${h.savedReplayUrl || 'Ready'}`)}
                    className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-[10px] uppercase px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Watch Replay</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };


  // 3. AUDIO ROOMS VIEW
  const renderAudioRooms = () => {
    if (currentRoom) {
      // ACTIVE AUDIO SPACE
      const isHostUser = currentRoom.hostId === user!.id;
      return (
        <div className="animate-fade-in space-y-6 bg-slate-900 border border-slate-800 p-6 rounded-2xl text-white min-h-[500px]">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center animate-pulse">
                <Mic className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white leading-tight">{currentRoom.title}</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Privacy: {currentRoom.privacy} • Hosted by @{currentRoom.hostName || 'Host'}</p>
              </div>
            </div>

            {/* Rec status banner */}
            <div className="flex items-center gap-2">
              {isRecordingRoom && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-600/10 border border-rose-500/20 rounded-md text-[9px] font-bold uppercase text-rose-400 tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
                  <span>REC ACTIVE</span>
                </span>
              )}
              {isHostUser ? (
                <button
                  onClick={toggleRecording}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition ${isRecordingRoom ? 'bg-slate-800 hover:bg-slate-700 text-rose-400' : 'bg-rose-600 hover:bg-rose-700 text-white'}`}
                >
                  {isRecordingRoom ? 'Stop Rec' : 'Start Recording'}
                </button>
              ) : null}
            </div>
          </div>

          {/* Speakers grid */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Speakers Stage</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {roomParticipants.filter(p => p.role === 'host' || p.role === 'speaker').map((speaker, idx) => (
                <div key={idx} className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 flex flex-col items-center text-center relative">
                  {/* Speaker audio wave pulse if unmuted */}
                  {!speaker.isMuted && (
                    <div className="absolute inset-0 rounded-xl border border-violet-500/30 animate-ping pointer-events-none" />
                  )}

                  <img
                    src={speaker.userAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                    alt=""
                    className="h-12 w-12 rounded-full object-cover border-2 border-violet-500"
                  />
                  <span className="text-xs font-black mt-2 leading-none text-slate-200 truncate max-w-full">@{speaker.username}</span>
                  <span className="text-[9px] text-violet-400 font-bold uppercase tracking-wider mt-1">{speaker.role}</span>

                  <div className="absolute bottom-2 right-2 text-slate-400">
                    {speaker.isMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
                  </div>

                  {/* Host Speaker Demote Control */}
                  {isRoomHost && speaker.userId !== user!.id && (
                    <button
                      onClick={() => hostDemoteSpeaker(speaker.userId)}
                      className="absolute top-2 right-2 text-rose-400 hover:text-rose-500 text-[9px] font-bold uppercase p-0.5"
                    >
                      Demote
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Listeners & Hand raisers */}
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Listeners</span>
            <div className="grid grid-cols-2 min-[400px]:grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-3">
              {roomParticipants.filter(p => p.role === 'listener').map((listener, idx) => (
                <div key={idx} className="flex flex-col items-center justify-center bg-slate-950/20 border border-slate-800/50 rounded-lg py-2 px-1 relative">
                  <img
                    src={listener.userAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80'}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover border border-slate-700"
                  />
                  <span className="text-[10px] text-slate-400 truncate max-w-full mt-1">@{listener.username}</span>

                  {listener.raisedHand && (
                    <div className="absolute -top-1 -right-1 bg-violet-600 text-white rounded-full p-0.5 animate-bounce shadow">
                      <Hand className="h-3 w-3 fill-current" />
                    </div>
                  )}

                  {/* Host invite speaker helper */}
                  {isRoomHost && listener.raisedHand && (
                    <button
                      onClick={() => hostInviteSpeaker(listener.userId)}
                      className="mt-1 bg-violet-600 hover:bg-violet-700 text-white font-black text-[8px] uppercase tracking-wider py-0.5 px-1 rounded block"
                    >
                      Promote
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Control Bar */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-800 pt-6">
            {/* Quick interactive emoji reaction block */}
            <div className="flex items-center gap-2">
              {['🔥', '👏', '🚀', '⭐', '❤️'].map((emoji, idx) => (
                <button
                  key={idx}
                  onClick={() => sendAudioReaction(emoji)}
                  className="h-9 w-9 bg-slate-800 hover:bg-slate-700 text-base rounded-lg transition flex items-center justify-center cursor-pointer"
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Speaking buttons */}
            <div className="flex items-center justify-center gap-3">
              {roomParticipants.find(p => p.userId === user!.id)?.role !== 'listener' ? (
                <button
                  onClick={toggleMuteSelf}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${isMicrophoneMuted ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-slate-800 hover:bg-slate-700 text-emerald-400'}`}
                >
                  {isMicrophoneMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  <span>{isMicrophoneMuted ? 'Muted' : 'Speaking'}</span>
                </button>
              ) : (
                <button
                  onClick={handleRaiseHandToggle}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${hasRaisedHand ? 'bg-violet-600 hover:bg-violet-700 text-white animate-pulse' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'}`}
                >
                  <Hand className="h-4 w-4" />
                  <span>{hasRaisedHand ? 'Hand Raised' : 'Request to Speak'}</span>
                </button>
              )}
            </div>

            {/* Room exit */}
            <div className="flex items-center justify-end">
              {isRoomHost ? (
                <button
                  onClick={endAudioRoom}
                  className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold uppercase px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  End Room for All
                </button>
              ) : (
                <button
                  onClick={leaveAudioRoom}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold uppercase px-4 py-2 rounded-xl transition cursor-pointer"
                >
                  Leave Space
                </button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-8 animate-fade-in">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Mic className="h-5 w-5 text-violet-600" />
              <span>Creator Audio Rooms</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">Engage in high fidelity audio panels. Speak on the stage or raise your hand to ask questions.</p>
          </div>
          <button
            onClick={() => setIsCreatingRoom(true)}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition shrink-0 cursor-pointer"
          >
            <Mic className="h-4 w-4" />
            <span>Start Audio Stage</span>
          </button>
        </div>

        {/* Start room modal */}
        <AnimatePresence>
          {isCreatingRoom && (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white border border-slate-100 rounded-2xl p-6 shadow-2xl max-w-md w-full relative"
              >
                <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4">Start High Fidelity Audio Room</h4>
                <form onSubmit={startAudioRoom} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Room Title</label>
                    <input
                      type="text"
                      required
                      placeholder="Tech & Startup Coffee Morning Talk"
                      value={roomForm.title}
                      onChange={e => setRoomForm({ ...roomForm, title: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Privacy Level</label>
                    <select
                      value={roomForm.privacy}
                      onChange={e => setRoomForm({ ...roomForm, privacy: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none text-slate-600"
                    >
                      <option value="public">Public (Anyone can listen)</option>
                      <option value="private">Private (Invite only speakers)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsCreatingRoom(false)}
                      className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-500 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      Open Audio Stage
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Active rooms list */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Stages</span>
          {audioRoomsList.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-2xl p-10 text-center text-slate-500 shadow-sm">
              <Mic className="h-8 w-8 text-slate-300 mx-auto mb-3" />
              <p className="text-xs font-medium">No audio rooms are currently live. Kick one off now!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {audioRoomsList.map((room, idx) => (
                <div key={idx} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-xs font-black text-slate-800 break-words line-clamp-1">{room.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-1 uppercase tracking-wider font-semibold">Hosted by @{room.hostName || 'Host'}</p>
                    </div>
                    <span className="bg-emerald-50 text-emerald-700 font-extrabold text-[9px] px-2 py-0.5 rounded-md uppercase">ACTIVE</span>
                  </div>

                  <div className="border-t border-slate-50 pt-4 mt-5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <img
                        src={room.hostAvatar}
                        alt=""
                        className="h-8 w-8 rounded-full object-cover border border-slate-100"
                      />
                      <div>
                        <span className="text-[10px] font-bold text-slate-600 block">Speakers: {room.speakers.length}</span>
                        <span className="text-[9px] text-slate-400 block">Listeners: {room.listeners.length}</span>
                      </div>
                    </div>

                    <button
                      onClick={() => joinAudioRoom(room)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved recordings list */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Saved Audio Room Recordings</span>
          {roomHistory.length === 0 ? (
            <p className="text-[11px] text-slate-400 italic">No saved audio recordings found.</p>
          ) : (
            <div className="bg-white border border-slate-100 rounded-2xl p-4 divide-y divide-slate-50 shadow-sm">
              {roomHistory.map((h, idx) => (
                <div key={idx} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                      <Volume2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{h.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Recording Saved • {new Date(h.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => alert(`Streaming high fidelity audio recording: ${h.recordingUrl}`)}
                    className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-[10px] uppercase px-3.5 py-1.5 rounded-lg transition cursor-pointer"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Play Audio</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };


  // 4. MONETIZATION VIEW
  const renderMonetization = () => {
    return (
      <div className="space-y-8 animate-fade-in">
        {/* Verification & Earnings header */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-950 to-emerald-950 text-white rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-36 h-36 bg-emerald-500/10 rounded-full blur-3xl" />
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-emerald-400" />
                <h3 className="text-lg font-bold text-white">Creator Monetization Center</h3>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">Unshackle your earning potential via tips, custom subscriptions, and professional verification badges.</p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-bold rounded-lg ${isCreatorVerified ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                {isCreatorVerified ? <CheckCircle2 className="h-4.5 w-4.5" /> : null}
                <span>{isCreatorVerified ? 'Verified Creator' : 'Unverified'}</span>
              </span>
              <button
                onClick={toggleVerification}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] uppercase tracking-wider px-3.5 py-2 rounded-lg transition cursor-pointer"
              >
                {isCreatorVerified ? 'Revoke Status' : 'Verify Instantly'}
              </button>
            </div>
          </div>

          {/* Earnings summary numbers */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 border-t border-slate-800 pt-6">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">Total Earnings</span>
              <h3 className="text-2xl font-bold text-emerald-400 mt-1">${earningsOverview.earnings.toFixed(2)}</h3>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">Total Tips</span>
              <h3 className="text-xl font-bold text-slate-200 mt-1">${earningsOverview.tips.toFixed(2)}</h3>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">Donations</span>
              <h3 className="text-xl font-bold text-slate-200 mt-1">${earningsOverview.donations.toFixed(2)}</h3>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest block font-bold">Active Members</span>
              <h3 className="text-xl font-bold text-violet-400 mt-1">{earningsOverview.subscribersCount} Supporters</h3>
            </div>
          </div>
        </div>

        {/* Subscription plans list & Support Tipping side-by-side */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Subscription plans */}
          <div className="lg:col-span-2 bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-5">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">My Subscription Tiers</h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {monetizationProfile?.subscriptionPlans?.map((plan: any, idx: number) => (
                <div key={idx} className="bg-slate-50 border border-slate-100 rounded-xl p-5 hover:border-emerald-500/40 transition duration-300 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-slate-800">{plan.name}</h5>
                      <span className="text-xs font-extrabold text-emerald-600">${plan.price}/mo</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">{plan.description}</p>
                  </div>
                  <button
                    onClick={() => subscribeToTier(user!.id, plan.id, plan.name, plan.price)}
                    className="w-full mt-5 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-500/20 text-slate-700 hover:text-emerald-700 font-extrabold text-[10px] uppercase py-2 rounded-lg transition cursor-pointer"
                  >
                    Subscribe Supporter
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Donate Tip box */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">Support & Tip Creators</h4>
            <form onSubmit={submitTip} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Creator ID</label>
                <input
                  type="text"
                  required
                  placeholder="Paste creator's user ID"
                  value={donationForm.creatorId}
                  onChange={e => setDonationForm({ ...donationForm, creatorId: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Amount ($ USD)</label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="10.00"
                  value={donationForm.amount}
                  onChange={e => setDonationForm({ ...donationForm, amount: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Type</label>
                <select
                  value={donationForm.type}
                  onChange={e => setDonationForm({ ...donationForm, type: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none text-slate-600"
                >
                  <option value="tip">One-time Tip</option>
                  <option value="donation">Generous Project Donation</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Attached Message</label>
                <input
                  type="text"
                  placeholder="Keep up the incredible content!"
                  value={donationForm.message}
                  onChange={e => setDonationForm({ ...donationForm, message: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
              >
                Send Money
              </button>
            </form>
          </div>
        </div>

        {/* Earnings history list */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Transactions History</span>
          {earningsOverview.history.length === 0 ? (
            <p className="text-[11px] text-slate-400 italic">No monetization history found.</p>
          ) : (
            <div className="bg-white border border-slate-100 rounded-2xl p-4 divide-y divide-slate-50 shadow-sm">
              {earningsOverview.history.map((tx: any, idx: number) => (
                <div key={idx} className="py-3 flex items-center justify-between">
                  <div>
                    <h5 className="text-xs font-bold text-slate-700">Received {tx.type === 'donation' ? 'Donation' : 'Tip'}</h5>
                    <p className="text-[10px] text-slate-400 mt-0.5">From @{tx.donorName} • "{tx.message || 'No message'}"</p>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg">+${tx.amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };


  // 5. MEDIA LIBRARY VIEW
  const renderMediaLibrary = () => {
    return (
      <div className="space-y-8 animate-fade-in">
        {/* Asset Uploader */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3.5 mb-5">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Upload to Creator Cloud (Cloudinary SIM CDN)</h4>
              <p className="text-xs text-slate-400">Add high performance visual assets directly into your unified libraries.</p>
            </div>
          </div>

          <form onSubmit={uploadAsset} className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <input
                type="text"
                required
                placeholder="Paste Image/Video URL (e.g. Unsplash, mixkit, or base64)"
                value={uploadForm.url}
                onChange={e => setUploadForm({ ...uploadForm, url: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-emerald-500 text-slate-700"
              />
            </div>

            <div>
              <select
                value={uploadForm.type}
                onChange={e => setUploadForm({ ...uploadForm, type: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs focus:outline-none text-slate-600 h-10"
              >
                <option value="image">Still Image</option>
                <option value="video">Motion Video</option>
              </select>
            </div>

            <div>
              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 rounded-xl text-xs transition cursor-pointer"
              >
                Upload File
              </button>
            </div>
          </form>
        </div>

        {/* Media grid list */}
        <div className="space-y-4">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">My Storage Library Assets</span>
          {mediaList.length === 0 ? (
            <div className="text-center py-10 bg-white border border-slate-100 rounded-2xl">
              <ImageIcon className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-400">Library storage is empty.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {mediaList.map((media, idx) => (
                <div key={idx} className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-between">
                  <div className="aspect-video bg-slate-900 overflow-hidden relative">
                    {media.type === 'video' ? (
                      <video
                        src={media.url}
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={media.url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}

                    <span className="absolute top-2.5 left-2.5 bg-slate-950/70 text-white text-[9px] font-bold px-2 py-0.5 rounded uppercase">
                      {media.context}
                    </span>
                    <span className="absolute bottom-2.5 right-2.5 bg-slate-950/70 text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded">
                      {media.size}
                    </span>
                  </div>

                  <div className="p-4 space-y-4">
                    {/* Optimization control */}
                    <div className="space-y-2 border-t border-slate-50 pt-3">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Cloudinary Fast-Transform Optimization</p>
                      
                      <div className="flex items-center gap-2">
                        <select
                          value={optimizationOption.format}
                          onChange={e => setOptimizationOption({ ...optimizationOption, format: e.target.value })}
                          className="bg-slate-50 border border-slate-200 rounded-md p-1 text-[9px] focus:outline-none text-slate-600"
                        >
                          <option value="webp">Format: WebP</option>
                          <option value="avif">Format: AVIF</option>
                        </select>
                        <select
                          value={optimizationOption.quality}
                          onChange={e => setOptimizationOption({ ...optimizationOption, quality: e.target.value })}
                          className="bg-slate-50 border border-slate-200 rounded-md p-1 text-[9px] focus:outline-none text-slate-600"
                        >
                          <option value="auto">Quality: Auto</option>
                          <option value="80">Quality: High</option>
                        </select>
                        <button
                          onClick={() => runOptimization(media.id)}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold p-1 rounded text-[9px] cursor-pointer shrink-0 transition"
                        >
                          Optimize
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-50 pt-3.5">
                      <button
                        onClick={() => alert(`Replacer active! Provide replacement URL via general uploads.`)}
                        className="flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-700 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Replace URL</span>
                      </button>

                      <button
                        onClick={() => deleteAsset(media.id)}
                        className="flex items-center gap-1 text-[10px] text-rose-500 hover:text-rose-600 cursor-pointer font-bold"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Asset</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };


  return (
    <div id="creator-hub-stage" className="space-y-6 max-w-5xl mx-auto pb-10">
      {/* Title block */}
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="h-10 w-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
          <Crown className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-xl font-black font-display text-slate-800 tracking-tight">Creator Space & Hub</h2>
          <p className="text-xs text-slate-400">Stream live content, manage interactive stages, monetize your crafts, and keep your CDNs optimized.</p>
        </div>
      </div>

      {/* Tabs navigation menu */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-50 border border-slate-200/50 p-1.5 rounded-2xl">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'analytics' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <BarChart2 className="h-4 w-4 text-emerald-500" />
          <span>Analytics & Studio</span>
        </button>

        <button
          onClick={() => setActiveTab('live')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'live' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Radio className="h-4 w-4 text-rose-500 animate-pulse" />
          <span>Live Broadcasts</span>
        </button>

        <button
          onClick={() => setActiveTab('audio')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'audio' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Mic className="h-4 w-4 text-violet-500" />
          <span>Audio Stages</span>
        </button>

        <button
          onClick={() => setActiveTab('monetization')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'monetization' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <DollarSign className="h-4 w-4 text-amber-500" />
          <span>Monetization Center</span>
        </button>

        <button
          onClick={() => setActiveTab('media')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${activeTab === 'media' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <ImageIcon className="h-4 w-4 text-blue-500" />
          <span>Media Library</span>
        </button>
      </div>

      {/* Primary content router */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
        {activeTab === 'analytics' && renderAnalytics()}
        {activeTab === 'live' && renderLiveStreams()}
        {activeTab === 'audio' && renderAudioRooms()}
        {activeTab === 'monetization' && renderMonetization()}
        {activeTab === 'media' && renderMediaLibrary()}
      </div>
    </div>
  );
};

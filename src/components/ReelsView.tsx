import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Bookmark, 
  Plus, 
  Trash2, 
  Edit, 
  Sparkles, 
  Play, 
  Pause,
  Send,
  X,
  Check,
  Eye,
  UserPlus,
  UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Reel, ReelComment } from '../types';

interface ReelCardProps {
  reel: Reel;
  onDelete: (reelId: string) => void;
  onUpdate: (updatedReel: Reel) => void;
  isActive: boolean;
  initialIsSaved?: boolean;
}

const ReelCard: React.FC<ReelCardProps> = ({ reel, onDelete, onUpdate, isActive, initialIsSaved }) => {
  const { user, refreshUser } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLiked, setIsLiked] = useState(reel.likes.includes(user?.id || ''));
  const [isSaved, setIsSaved] = useState(Boolean(initialIsSaved));
  const [isFollowing, setIsFollowing] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editCaption, setEditCaption] = useState(reel.caption);
  const [viewsCount, setViewsCount] = useState(reel.views?.length || 0);
  const [copied, setCopied] = useState(false);

  // Sync saved, follow, and views status without N+1 fetches
  useEffect(() => {
    setViewsCount(reel.views?.length || 0);
    if (user) {
      setIsLiked(reel.likes.includes(user.id));
      setIsFollowing(user.following?.includes(reel.userId) || false);
      if (initialIsSaved !== undefined) {
        setIsSaved(initialIsSaved);
      }
    }
  }, [reel.likes, reel.views?.length, reel.userId, user, initialIsSaved]);

  // Handle Video Playback when element is Active Viewport Card
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      video.play()
        .then(() => {
          setIsPlaying(true);
          // Log view
          axios.post(`/api/reels/${reel.id}/view`)
            .then(res => setViewsCount(res.data.viewsCount))
            .catch(err => console.error(err));
        })
        .catch(() => setIsPlaying(false));
    } else {
      video.pause();
      video.currentTime = 0;
      setIsPlaying(false);
    }
  }, [isActive, reel.id]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const handleLike = async () => {
    if (!user) return;
    try {
      const res = await axios.post(`/api/reels/${reel.id}/like`);
      setIsLiked(res.data.isLiked);
      onUpdate({ ...reel, likes: res.data.likes });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    if (!user) return;
    try {
      const res = await axios.post(`/api/reels/${reel.id}/save`);
      setIsSaved(res.data.isSaved);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFollow = async () => {
    if (!user) return;
    try {
      const res = await axios.post(`/api/users/follow/${reel.userId}`);
      setIsFollowing(res.data.isFollowing);
      refreshUser();
    } catch (err) {
      console.error(err);
    }
  };

  const handleShare = () => {
    const shareUrl = `${window.location.origin}/reel/${reel.id}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    try {
      const res = await axios.post(`/api/reels/${reel.id}/comment`, { content: newCommentText });
      onUpdate({ ...reel, comments: res.data.comments });
      setNewCommentText('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEdit = async () => {
    try {
      const res = await axios.patch(`/api/reels/${reel.id}`, { caption: editCaption });
      onUpdate(res.data.reel);
      setIsEditing(false);
    } catch (err) {
      console.error(err);
    }
  };

  const isOwnReel = user?.id === reel.userId;

  return (
    <div className="relative w-full max-w-[420px] aspect-[9/16] bg-slate-950 rounded-2xl overflow-hidden shadow-2xl border border-slate-900 group snap-start mx-auto flex flex-col justify-center">
      
      {/* Video element */}
      <video
        ref={videoRef}
        src={reel.videoUrl}
        poster={reel.thumbnailUrl}
        loop
        playsInline
        muted
        onClick={togglePlay}
        className="w-full h-full object-cover cursor-pointer"
      />

      {/* Play/Pause Overlay Icon Feedback */}
      <div 
        onClick={togglePlay}
        className="absolute inset-0 flex items-center justify-center bg-black/10 opacity-0 hover:opacity-100 transition-opacity pointer-events-none"
      >
        <div className="h-14 w-14 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white">
          {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-1" />}
        </div>
      </div>

      {/* Left Bottom Info Overlay */}
      <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 via-black/45 to-transparent p-5 text-white flex flex-col gap-2.5 pointer-events-none">
        
        {/* Creator Identity */}
        <div className="flex items-center gap-2.5 pointer-events-auto">
          <img
            src={reel.userAvatar}
            alt={reel.username}
            className="h-9 w-9 rounded-full object-cover border border-white/20"
          />
          <div className="flex flex-col">
            <span className="text-xs font-bold leading-tight">@{reel.username}</span>
            <span className="text-[9px] text-white/60">Creative Reel Creator</span>
          </div>

          {/* Follow Creator Toggle */}
          {!isOwnReel && (
            <button
              onClick={handleFollow}
              className={`ml-2 px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer transition ${
                isFollowing 
                  ? 'bg-white/15 text-white hover:bg-white/25' 
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {isFollowing ? <UserCheck className="h-3 w-3" /> : <UserPlus className="h-3 w-3" />}
              <span>{isFollowing ? 'Following' : 'Follow'}</span>
            </button>
          )}
        </div>

        {/* View count indicator */}
        <div className="flex items-center gap-1.5 text-[10px] text-white/70">
          <Eye className="h-3.5 w-3.5" />
          <span>{viewsCount} {viewsCount === 1 ? 'view' : 'views'}</span>
        </div>

        {/* Caption and hashtags */}
        {isEditing ? (
          <div className="flex gap-2 items-center pointer-events-auto mt-1">
            <input
              type="text"
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              className="bg-black/50 border border-white/20 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none flex-1"
            />
            <button 
              onClick={handleSaveEdit} 
              className="p-1.5 bg-emerald-600 rounded-lg text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            <button 
              onClick={() => setIsEditing(false)} 
              className="p-1.5 bg-white/10 rounded-lg text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <p className="text-xs text-white/95 leading-normal font-medium max-h-16 overflow-y-auto pr-8">
            {reel.caption}
          </p>
        )}
      </div>

      {/* Right Side Vertical Action Rail */}
      <div className="absolute right-3.5 bottom-24 flex flex-col items-center gap-4.5 z-10 text-white">
        
        {/* Like action */}
        <button
          onClick={handleLike}
          className="flex flex-col items-center gap-1 group cursor-pointer"
        >
          <div className={`h-11 w-11 rounded-full flex items-center justify-center backdrop-blur-md transition-transform active:scale-90 ${
            isLiked ? 'bg-rose-500/80 text-white' : 'bg-black/40 text-white hover:bg-black/60'
          }`}>
            <Heart className={`h-5.5 w-5.5 ${isLiked ? 'fill-current' : ''}`} />
          </div>
          <span className="text-[10px] font-bold text-shadow">{reel.likes.length}</span>
        </button>

        {/* Comments drawer trigger */}
        <button
          onClick={() => setShowComments(true)}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <div className="h-11 w-11 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center backdrop-blur-md transition">
            <MessageCircle className="h-5.5 w-5.5" />
          </div>
          <span className="text-[10px] font-bold text-shadow">{reel.comments.length}</span>
        </button>

        {/* Save/Bookmark action */}
        <button
          onClick={handleSave}
          className="flex flex-col items-center gap-1 cursor-pointer"
        >
          <div className={`h-11 w-11 rounded-full flex items-center justify-center backdrop-blur-md transition ${
            isSaved ? 'bg-amber-500/80 text-white' : 'bg-black/40 text-white hover:bg-black/60'
          }`}>
            <Bookmark className={`h-5.5 w-5.5 ${isSaved ? 'fill-current' : ''}`} />
          </div>
          <span className="text-[10px] font-bold text-shadow">{isSaved ? 'Saved' : 'Save'}</span>
        </button>

        {/* Copy share link */}
        <button
          onClick={handleShare}
          className="flex flex-col items-center gap-1 cursor-pointer relative"
        >
          <div className="h-11 w-11 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center backdrop-blur-md transition">
            <Share2 className="h-5.5 w-5.5" />
          </div>
          <span className="text-[10px] font-bold text-shadow">{copied ? 'Copied' : 'Share'}</span>
        </button>

        {/* Owner Controls (Delete / Edit) */}
        {isOwnReel && (
          <>
            <button
              onClick={() => setIsEditing(true)}
              className="flex flex-col items-center gap-1 cursor-pointer"
              title="Edit Reel"
            >
              <div className="h-11 w-11 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center backdrop-blur-md transition">
                <Edit className="h-4.5 w-4.5" />
              </div>
            </button>

            <button
              onClick={() => onDelete(reel.id)}
              className="flex flex-col items-center gap-1 cursor-pointer"
              title="Delete Reel"
            >
              <div className="h-11 w-11 rounded-full bg-rose-600/80 hover:bg-rose-700/90 flex items-center justify-center backdrop-blur-md transition">
                <Trash2 className="h-4.5 w-4.5" />
              </div>
            </button>
          </>
        )}
      </div>

      {/* COMMENTS DRAWER SLIDE-UP */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute bottom-0 left-0 w-full h-[65%] bg-white rounded-t-2xl z-20 flex flex-col shadow-2xl border-t border-slate-100"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between px-4.5 py-3.5 border-b border-slate-50">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-emerald-500" />
                <span>Comments ({reel.comments.length})</span>
              </span>
              <button 
                aria-label="Close comments"
                onClick={() => setShowComments(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto px-4.5 py-3 divide-y divide-slate-50">
              {reel.comments.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-2 text-center py-10">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">No comments yet</span>
                  <p className="text-[10px] text-slate-400 max-w-xs">Be the very first to express feedback on this short creative reel.</p>
                </div>
              ) : (
                reel.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 py-3 first:pt-0">
                    <img
                      src={comment.userAvatar}
                      alt={comment.username}
                      className="h-8 w-8 rounded-full object-cover border border-slate-100 mt-0.5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 leading-tight">@{comment.username}</span>
                        <span className="text-[9px] text-slate-400">
                          {new Date(comment.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1 leading-normal break-words">
                        {comment.content}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Comment Form */}
            <form 
              onSubmit={handleAddComment}
              className="p-3 border-t border-slate-100 bg-slate-50 flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Write a public comment..."
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="flex-1 bg-white rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none border border-slate-200"
              />
              <button
                type="submit"
                aria-label="Submit comment"
                className="p-2 bg-emerald-600 rounded-xl text-white hover:bg-emerald-700 cursor-pointer flex items-center justify-center transition shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export const ReelsView: React.FC = () => {
  const { refreshUser } = useAuth();
  const { registerActivityListener } = useSocket();
  const [reels, setReels] = useState<Reel[]>([]);
  const [savedReelIds, setSavedReelIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [showUploadModal, setShowUploadModal] = useState(false);

  // New reel states
  const [videoUrl, setVideoUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const containerRef = useRef<HTMLDivElement>(null);

  const fetchReels = async () => {
    try {
      const [res, savedRes] = await Promise.all([
        axios.get('/api/reels'),
        axios.get('/api/reels?saved=true').catch(() => ({ data: { reels: [] } }))
      ]);
      setReels(res.data.reels);
      setSavedReelIds(new Set((savedRes.data.reels || []).map((r: Reel) => r.id)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReels();
    return registerActivityListener((evt) => {
      if (evt.type === 'reel_created' && evt.reel) {
        setReels(prev => (prev.some(r => r.id === evt.reel.id) ? prev : [evt.reel, ...prev]));
      } else if (evt.type === 'reel_updated' && evt.reel) {
        setReels(prev => prev.map(r => (r.id === evt.reel.id ? { ...r, ...evt.reel } : r)));
      } else if (evt.type === 'reel_deleted' && evt.reelId) {
        setReels(prev => prev.filter(r => r.id !== evt.reelId));
      } else if (evt.type === 'reel_liked' && evt.reelId) {
        setReels(prev => prev.map(r => (r.id === evt.reelId ? { ...r, likes: evt.likes } : r)));
      } else if (evt.type === 'reel_commented' && evt.reelId && Array.isArray(evt.comments)) {
        setReels(prev => prev.map(r => (r.id === evt.reelId ? { ...r, comments: evt.comments } : r)));
      } else if (evt.type === 'reel_viewed' && evt.reelId && typeof evt.viewsCount === 'number') {
        setReels(prev => prev.map(r => {
          if (r.id !== evt.reelId) return r;
          const currentViews = r.views || [];
          return currentViews.length >= evt.viewsCount ? r : { ...r, views: [...currentViews, ...Array(evt.viewsCount - currentViews.length).fill('viewer')] };
        }));
      } else if (evt.type === 'follow_toggled') {
        refreshUser();
      }
    });
  }, []);

  // Handle Scroll Snap Intersection to trigger Autoplay
  useEffect(() => {
    const container = containerRef.current;
    if (!container || reels.length === 0) return;

    const handleScroll = () => {
      const children = container.children;
      const containerTop = container.getBoundingClientRect().top;
      const containerHeight = container.clientHeight;
      const center = containerTop + containerHeight / 2;

      let minDiff = Infinity;
      let activeIndex = 0;

      for (let i = 0; i < children.length; i++) {
        const rect = children[i].getBoundingClientRect();
        const childCenter = rect.top + rect.height / 2;
        const diff = Math.abs(center - childCenter);

        if (diff < minDiff) {
          minDiff = diff;
          activeIndex = i;
        }
      }
      setActiveReelIndex(activeIndex);
    };

    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [reels]);

  const handleDeleteReel = async (reelId: string) => {
    if (!window.confirm('Delete this creative reel?')) return;
    try {
      await axios.delete(`/api/reels/${reelId}`);
      setReels(prev => prev.filter(r => r.id !== reelId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateReel = (updatedReel: Reel) => {
    setReels(prev => prev.map(r => r.id === updatedReel.id ? updatedReel : r));
  };

  const handleUploadReel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoUrl) {
      setErrorMsg('Video URL is required.');
      return;
    }

    setUploading(true);
    setErrorMsg('');

    try {
      const res = await axios.post('/api/reels', {
        videoUrl,
        caption,
        thumbnailUrl
      });
      setReels(prev => [res.data.reel, ...prev]);
      setShowUploadModal(false);
      setVideoUrl('');
      setCaption('');
      setThumbnailUrl('');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.response?.data?.error || 'Failed to upload reel.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 animate-spin">
          <Sparkles className="h-5 w-5 text-emerald-500 animate-pulse" />
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Loading short-videos...</span>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col gap-6 relative">
      
      {/* Top Controller Rail */}
      <div className="flex items-center justify-between bg-white rounded-2xl border border-slate-100 p-4 shadow-sm max-w-lg mx-auto w-full">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold shrink-0">
            🎬
          </div>
          <div>
            <h2 className="text-xs font-bold text-slate-800">Creative Reels Feed</h2>
            <p className="text-[9px] text-slate-400 font-medium">Vertical video streams</p>
          </div>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-bold transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Upload Reel</span>
        </button>
      </div>

      {/* Reels Feed Viewport */}
      {reels.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
          <div className="text-3xl">🎥</div>
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">No Reels Found</h3>
          <p className="text-[10px] text-slate-400 max-w-xs">Be the very first to launch a creative short-video on this platform.</p>
        </div>
      ) : (
        <div 
          ref={containerRef}
          className="w-full max-h-[660px] overflow-y-scroll snap-y snap-mandatory scroll-smooth no-scrollbar space-y-6 pb-20"
        >
          {reels.map((reel, index) => (
            <ReelCard
              key={reel.id}
              reel={reel}
              initialIsSaved={savedReelIds.has(reel.id)}
              onDelete={handleDeleteReel}
              onUpdate={handleUpdateReel}
              isActive={index === activeReelIndex}
            />
          ))}
        </div>
      )}

      {/* UPLOAD REEL MODAL */}
      <AnimatePresence>
        {showUploadModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl border border-slate-100 shadow-2xl p-6 max-w-md w-full relative"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-50 mb-4">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  <span>Publish Short Video Reel</span>
                </span>
                <button 
                  aria-label="Close upload modal"
                  onClick={() => setShowUploadModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleUploadReel} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Video URL (Required)</label>
                  <input
                    type="url"
                    placeholder="Paste vertical MP4 video link..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className="w-full bg-slate-50 border border-transparent focus:border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none"
                    required
                  />
                  <p className="text-[8.5px] text-slate-400 mt-1">
                    Tip: Feel free to paste any mp4 video link (e.g. from Pexels, Unsplash, or Mixkit).
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Cover Image Thumbnail (Optional)</label>
                  <input
                    type="url"
                    placeholder="Paste JPG/PNG image link..."
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                    className="w-full bg-slate-50 border border-transparent focus:border-slate-200 focus:bg-white rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Caption Description</label>
                  <textarea
                    placeholder="Write a descriptive caption with #hashtags..."
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-50 border border-transparent focus:border-slate-200 focus:bg-white rounded-xl p-3.5 text-xs text-slate-800 focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <span className="text-[10px] font-bold text-rose-600 block">{errorMsg}</span>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-slate-50">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    {uploading ? 'Publishing...' : 'Publish Reel'}
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

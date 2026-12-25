import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Plus, X, ChevronLeft, ChevronRight, Play, Pause, Film, Image as ImageIcon, Eye, Trash2 } from 'lucide-react';
import { UserStories, Story } from '../types';
import { motion, AnimatePresence } from 'motion/react';

export const StoryList: React.FC = () => {
  const { user } = useAuth();
  const { registerActivityListener } = useSocket();
  const [activeStories, setActiveStories] = useState<UserStories[]>([]);
  const [loading, setLoading] = useState(true);

  // Story Viewer state
  const [viewingUserIndex, setViewingUserIndex] = useState<number | null>(null);
  const [viewingStoryIndex, setViewingStoryIndex] = useState<number>(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // New Story Creation state
  const [showCreator, setShowCreator] = useState(false);
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [posting, setPosting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Presets of modern stock wallpapers to easily choose a beautiful visual style
  const STOCK_STORY_PRESETS = [
    { type: 'image', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=600&q=80', label: 'Pastel Aura' },
    { type: 'image', url: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=600&q=80', label: 'Sunset Glow' },
    { type: 'image', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80', label: 'Vapor Wave' },
    { type: 'image', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=600&q=80', label: 'Ocean Tide' },
  ];

  const fetchStories = async () => {
    try {
      const res = await axios.get('/api/stories/active');
      setActiveStories(res.data.activeStories);
    } catch (err) {
      console.error('Failed to load active stories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStories();
    return registerActivityListener((evt) => {
      if (evt.type === 'story_created' || evt.type === 'story_deleted') {
        fetchStories();
      } else if (evt.type === 'story_seen' && evt.storyId && Array.isArray(evt.views)) {
        setActiveStories(prev =>
          prev.map(group => ({
            ...group,
            stories: group.stories.map(s => (s.id === evt.storyId ? { ...s, views: evt.views } : s))
          }))
        );
      }
    });
  }, []);

  // Close Story Viewer on Escape key
  useEffect(() => {
    if (viewingUserIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setViewingUserIndex(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingUserIndex]);

  // Story playback timer
  useEffect(() => {
    if (viewingUserIndex === null) return;

    const currentUserStories = activeStories[viewingUserIndex]?.stories || [];
    if (currentUserStories.length === 0) return;

    if (isPaused) return;

    const STORY_DURATION_MS = 5000; // 5 seconds per story
    const INTERVAL_MS = 50; // update bar every 50ms
    const step = (INTERVAL_MS / STORY_DURATION_MS) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          // Go to next story
          if (viewingStoryIndex < currentUserStories.length - 1) {
            setViewingStoryIndex((idx) => idx + 1);
            return 0;
          } else {
            // Go to next user
            if (viewingUserIndex < activeStories.length - 1) {
              setViewingUserIndex((idx) => idx + 1);
              setViewingStoryIndex(0);
              return 0;
            } else {
              // End of all stories, close viewer
              setViewingUserIndex(null);
              setViewingStoryIndex(0);
              return 0;
            }
          }
        }
        return prev + step;
      });
    }, INTERVAL_MS);

    return () => clearInterval(timer);
  }, [viewingUserIndex, viewingStoryIndex, isPaused, activeStories]);

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl.trim()) return;

    setPosting(true);
    try {
      await axios.post('/api/stories', { mediaUrl, mediaType });
      setMediaUrl('');
      setShowCreator(false);
      fetchStories();
    } catch (err) {
      console.error('Failed to create story:', err);
    } finally {
      setPosting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrl(reader.result);
        setMediaType(file.type.startsWith('video') ? 'video' : 'image');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePrev = () => {
    if (viewingUserIndex === null) return;
    setProgress(0);

    if (viewingStoryIndex > 0) {
      setViewingStoryIndex((idx) => idx - 1);
    } else {
      // Go to previous user
      if (viewingUserIndex > 0) {
        setViewingUserIndex((idx) => idx - 1);
        const prevUserStoriesCount = activeStories[viewingUserIndex - 1]?.stories.length || 1;
        setViewingStoryIndex(prevUserStoriesCount - 1);
      } else {
        // Wrap back to beginning
        setViewingStoryIndex(0);
      }
    }
  };

  const handleNext = () => {
    if (viewingUserIndex === null) return;
    setProgress(0);

    const currentUserStories = activeStories[viewingUserIndex]?.stories || [];

    if (viewingStoryIndex < currentUserStories.length - 1) {
      setViewingStoryIndex((idx) => idx + 1);
    } else {
      // Go to next user
      if (viewingUserIndex < activeStories.length - 1) {
        setViewingUserIndex((idx) => idx + 1);
        setViewingStoryIndex(0);
      } else {
        // End of all, close
        setViewingUserIndex(null);
        setViewingStoryIndex(0);
      }
    }
  };

  // Mark active story as seen automatically
  useEffect(() => {
    if (viewingUserIndex === null || !user) return;
    const currentStory = activeStories[viewingUserIndex]?.stories[viewingStoryIndex];
    if (!currentStory) return;

    const markAsSeen = async () => {
      try {
        await axios.post(`/api/stories/${currentStory.id}/seen`);
        setActiveStories((prev) =>
          prev.map((userStory, uIdx) => {
            if (uIdx !== viewingUserIndex) return userStory;
            return {
              ...userStory,
              stories: userStory.stories.map((s, sIdx) => {
                if (sIdx !== viewingStoryIndex) return s;
                const views = s.views || [];
                if (!views.includes(user.id)) {
                  return { ...s, views: [...views, user.id] };
                }
                return s;
              }),
            };
          })
        );
      } catch (err) {
        console.error('Failed to mark story as seen:', err);
      }
    };

    markAsSeen();
  }, [viewingUserIndex, viewingStoryIndex, user]);

  const handleDeleteStory = async (storyId: string) => {
    if (!window.confirm('Are you sure you want to delete this story?')) return;
    try {
      await axios.delete(`/api/stories/${storyId}`);
      setActiveStories((prev) => {
        const updated = prev
          .map((userStory) => {
            if (userStory.userId !== user.id) return userStory;
            return {
              ...userStory,
              stories: userStory.stories.filter((s) => s.id !== storyId),
            };
          })
          .filter((userStory) => userStory.stories.length > 0);

        if (updated.length === 0 || !updated[viewingUserIndex as number]) {
          setViewingUserIndex(null);
        } else {
          const nextStories = updated[viewingUserIndex as number].stories;
          if (viewingStoryIndex >= nextStories.length) {
            setViewingStoryIndex(Math.max(0, nextStories.length - 1));
          }
        }
        return updated;
      });
    } catch (err) {
      console.error('Failed to delete story:', err);
    }
  };

  if (!user) return null;

  return (
    <div className="w-full">
      {/* Horizontal List of Stories */}
      <div className="flex items-center gap-4 bg-white border border-slate-100 rounded-2xl p-4 overflow-x-auto no-scrollbar shadow-sm">
        
        {/* "Create Story" trigger bubble */}
        <div className="flex flex-col items-center shrink-0">
          <button
            onClick={() => setShowCreator(true)}
            className="h-14 w-14 rounded-full bg-slate-50 border-2 border-dashed border-slate-300 hover:border-emerald-500 hover:bg-emerald-50/20 flex items-center justify-center text-slate-500 hover:text-emerald-600 transition duration-200 cursor-pointer relative group"
          >
            <Plus className="h-6 w-6 group-hover:scale-110 transition-transform" />
          </button>
          <span className="text-[10px] font-bold text-slate-500 mt-2">New Story</span>
        </div>

        {loading ? (
          <div className="flex gap-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-col items-center shrink-0 animate-pulse">
                <div className="h-14 w-14 rounded-full bg-slate-100 border-2 border-slate-200" />
                <div className="h-2 w-10 bg-slate-100 rounded mt-2" />
              </div>
            ))}
          </div>
        ) : (
          activeStories.map((userStory, idx) => {
            const hasUnseen = userStory.stories.some((s) => !s.views?.includes(user.id));
            return (
              <div
                key={userStory.userId}
                onClick={() => {
                  setViewingUserIndex(idx);
                  setViewingStoryIndex(0);
                  setProgress(0);
                  setIsPaused(false);
                }}
                className="flex flex-col items-center shrink-0 cursor-pointer group"
              >
                <div className={`p-[2px] rounded-full transition-transform duration-200 group-hover:scale-105 border-2 ${
                  hasUnseen
                    ? 'border-emerald-500 animate-pulse bg-gradient-to-tr from-emerald-400 to-teal-500'
                    : 'border-slate-200'
                }`}>
                  <img
                    src={userStory.userAvatar}
                    alt={userStory.username}
                    referrerPolicy="no-referrer"
                    className="h-13 w-13 rounded-full object-cover border-2 border-white"
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-700 mt-2 max-w-[64px] truncate">
                  {userStory.userId === user.id ? 'My Story' : `@${userStory.username}`}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Story Creation Dialog */}
      {showCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h3 className="text-sm font-bold text-slate-800">Add to Story</h3>
              <button
                onClick={() => setShowCreator(false)}
                className="p-1 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleCreateStory} className="p-6 space-y-5">
              {/* File upload zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:bg-slate-50/50 hover:border-emerald-500 transition-all cursor-pointer group"
              >
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileUpload}
                  ref={fileInputRef}
                  className="hidden"
                />
                <div className="flex justify-center gap-3 text-slate-400 mb-2 group-hover:text-emerald-500 transition-colors">
                  <ImageIcon className="h-7 w-7" />
                  <Film className="h-7 w-7" />
                </div>
                <p className="text-xs font-bold text-slate-700">Upload custom image or video</p>
                <p className="text-[10px] text-slate-400 mt-1">Drag & drop or browse from storage</p>
              </div>

              {/* Stock Presets selection */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5">Or use a beautiful background preset</span>
                <div className="grid grid-cols-4 gap-2">
                  {STOCK_STORY_PRESETS.map((preset, pIdx) => (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => {
                        setMediaUrl(preset.url);
                        setMediaType(preset.type as 'image' | 'video');
                      }}
                      className={`h-14 rounded-xl overflow-hidden relative border transition-all ${
                        mediaUrl === preset.url ? 'ring-2 ring-emerald-500 border-transparent scale-95' : 'border-slate-100 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Preview */}
              {mediaUrl && (
                <div className="rounded-2xl border border-slate-100 p-3 bg-slate-50 relative">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Live Preview</span>
                  <div className="h-44 rounded-xl overflow-hidden relative bg-black flex items-center justify-center">
                    {mediaType === 'video' ? (
                      <video src={mediaUrl} className="w-full h-full object-cover" controls muted />
                    ) : (
                      <img src={mediaUrl} alt="Preview" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setMediaUrl('')}
                    className="absolute top-2.5 right-2.5 bg-slate-900/60 p-1.5 rounded-full text-white hover:bg-slate-900 transition"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={posting || !mediaUrl}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
              >
                {posting ? 'Publishing Story...' : 'Share My Story'}
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* Cinematic Full-Screen Story Viewer Overlay */}
      <AnimatePresence>
        {viewingUserIndex !== null && activeStories[viewingUserIndex] && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl">
            
            {/* Left and Right Desktop Arrow Buttons */}
            <button
              onClick={handlePrev}
              className="hidden sm:flex absolute left-8 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              onClick={handleNext}
              className="hidden sm:flex absolute right-8 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            {/* Main Viewer Card */}
            <div className="relative w-full max-w-md h-full sm:h-[80vh] sm:rounded-3xl sm:border sm:border-white/10 overflow-hidden bg-black flex flex-col justify-between">
              
              {/* Playback Progress Bars (One bar per story) */}
              <div className="absolute top-4 left-0 w-full px-4 flex gap-1 z-30">
                {activeStories[viewingUserIndex].stories.map((story, idx) => {
                  let width = '0%';
                  if (idx < viewingStoryIndex) width = '100%';
                  if (idx === viewingStoryIndex) width = `${progress}%`;
                  return (
                    <div key={story.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all ease-linear"
                        style={{ width, transitionDuration: '50ms' }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Story Header (Avatar, Username, Close, Play/Pause) */}
              <div className="absolute top-8 left-0 w-full px-4 flex items-center justify-between z-30">
                <div className="flex items-center gap-3">
                  <img
                    src={activeStories[viewingUserIndex].userAvatar}
                    alt={activeStories[viewingUserIndex].username}
                    className="h-9 w-9 rounded-full object-cover border border-white/20"
                  />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-white">@{activeStories[viewingUserIndex].username}</span>
                    <span className="text-[9px] text-white/60">
                      {new Date(activeStories[viewingUserIndex].stories[viewingStoryIndex]?.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    aria-label={isPaused ? 'Play story' : 'Pause story'}
                    onClick={() => setIsPaused(!isPaused)}
                    className="p-1.5 rounded-full hover:bg-white/10 text-white cursor-pointer"
                  >
                    {isPaused ? <Play className="h-4.5 w-4.5" /> : <Pause className="h-4.5 w-4.5" />}
                  </button>
                  <button
                    aria-label="Close story viewer"
                    onClick={() => setViewingUserIndex(null)}
                    className="p-1.5 rounded-full hover:bg-white/10 text-white cursor-pointer"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>

              {/* Touch split overlay to skip or go back easily on tap */}
              <div className="absolute inset-0 z-10 flex">
                <div onClick={handlePrev} className="w-1/3 h-full cursor-pointer" />
                <div onClick={() => setIsPaused(!isPaused)} className="w-1/3 h-full cursor-pointer" />
                <div onClick={handleNext} className="w-1/3 h-full cursor-pointer" />
              </div>

              {/* Media Content */}
              <div className="flex-1 w-full flex items-center justify-center bg-zinc-950">
                {activeStories[viewingUserIndex].stories[viewingStoryIndex]?.mediaType === 'video' ? (
                  <video
                    src={activeStories[viewingUserIndex].stories[viewingStoryIndex]?.mediaUrl}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <img
                    src={activeStories[viewingUserIndex].stories[viewingStoryIndex]?.mediaUrl}
                    alt="Story media"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                )}
              </div>

              {/* View Count and Delete Option overlay (z-30 to be interactive over the tap overlay) */}
              <div className="absolute bottom-6 left-0 w-full px-6 flex items-center justify-between z-30 bg-black/40 backdrop-blur-md py-3 rounded-b-3xl">
                <div className="flex items-center gap-1.5 text-white/90 text-xs font-semibold">
                  <Eye className="h-4 w-4 text-emerald-400" />
                  <span>
                    {activeStories[viewingUserIndex].stories[viewingStoryIndex]?.views?.length || 0} {(activeStories[viewingUserIndex].stories[viewingStoryIndex]?.views?.length || 0) === 1 ? 'view' : 'views'}
                  </span>
                </div>
                {activeStories[viewingUserIndex].userId === user.id && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const currentStory = activeStories[viewingUserIndex].stories[viewingStoryIndex];
                      if (currentStory) {
                        handleDeleteStory(currentStory.id);
                      }
                    }}
                    className="p-1.5 rounded-full hover:bg-white/10 text-rose-400 hover:text-rose-500 cursor-pointer transition"
                    title="Delete Story"
                  >
                    <Trash2 className="h-4.5 w-4.5" />
                  </button>
                )}
              </div>

            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

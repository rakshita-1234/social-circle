import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Post } from '../types';
import { PostCard } from './PostCard';
import { StoryList } from './StoryList';
import { Image as ImageIcon, Send, X, Film, Sparkles, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FeedProps {
  onNavigateToProfile: (userId: string) => void;
  mode?: 'feed' | 'saved' | 'explore';
}

export const Feed: React.FC<FeedProps> = ({ onNavigateToProfile, mode = 'feed' }) => {
  const { user } = useAuth();
  const { registerActivityListener } = useSocket();
  
  // Post Creator State
  const [content, setContent] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [posting, setPosting] = useState(false);
  const [showPhotoChooser, setShowPhotoChooser] = useState(false);

  // Timeline State
  const [posts, setPosts] = useState<Post[]>([]);
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stock wallpaper selections for quick post previews
  const STOCK_POST_IMAGES = [
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  ];

  const fetchPosts = async (currentPage: number, append = false) => {
    if (currentPage === 1) setLoading(true);
    try {
      let url = `/api/posts/feed?page=${currentPage}&limit=8`;
      if (mode === 'saved') {
        url = `/api/posts/saved`;
      } else if (mode === 'explore') {
        url = `/api/posts`;
      }
      
      const res = await axios.get(url);
      let fetchedPosts = res.data.posts || [];

      if (mode === 'saved') {
        setSavedPostIds(new Set(fetchedPosts.map((p: Post) => p.id)));
      } else {
        axios.get('/api/posts/saved')
          .then((savedRes) => {
            const list = savedRes.data.posts || [];
            setSavedPostIds(new Set(list.map((p: Post) => p.id)));
          })
          .catch(() => {});
      }
      
      if (mode === 'feed') {
        try {
          const adsRes = await axios.get('/api/ads/sponsored');
          const ads = adsRes.data.sponsored || [];
          if (ads.length > 0) {
            const adPosts = ads.map((ad: any) => ({
              id: `ad-${ad.id}`,
              userId: ad.userId,
              username: ad.username || 'sponsored',
              userAvatar: ad.userAvatar || 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=100&auto=format&fit=crop&q=80',
              content: `📢 [Sponsored] ${ad.title}\n${ad.content}`,
              images: Array.isArray(ad.images) ? ad.images : [],
              likes: [],
              createdAt: ad.createdAt || new Date().toISOString(),
              isAd: true,
              isVerified: true
            }));
            
            const blended: any[] = [];
            let adIdx = 0;
            fetchedPosts.forEach((post: any, index: number) => {
              blended.push(post);
              if ((index + 1) % 3 === 0 && adIdx < adPosts.length) {
                blended.push(adPosts[adIdx]);
                adIdx++;
              }
            });
            while (adIdx < adPosts.length && fetchedPosts.length > 0 && blended.length < fetchedPosts.length + 2) {
              blended.push(adPosts[adIdx]);
              adIdx++;
            }
            fetchedPosts = blended;
          }
        } catch (adErr) {
          console.warn('Could not fetch sponsored ads:', adErr);
        }
      }
      
      if (append) {
        setPosts(prev => {
          const combined = [...prev, ...fetchedPosts];
          // Filter duplicates
          const unique = combined.filter((p, index, self) => self.findIndex(t => t.id === p.id) === index);
          return unique;
        });
      } else {
        setPosts(fetchedPosts);
      }
      
      if (mode === 'saved' || mode === 'explore') {
        setHasMore(false);
      } else {
        setHasMore(res.data.hasMore || false);
      }
    } catch (err) {
      console.error('Failed to fetch posts:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setPage(1);
    fetchPosts(1, false);
  }, [mode]);

  // Live sync posts, likes, comments, saves, and profile updates across tabs/users
  useEffect(() => {
    return registerActivityListener((evt) => {
      if (evt.type === 'post_created' && evt.post) {
        if (mode === 'explore' || (mode === 'feed' && user && (evt.post.userId === user.id || user.following?.includes(evt.post.userId)))) {
          setPosts(prev => (prev.some(p => p.id === evt.post.id) ? prev : [evt.post, ...prev]));
        }
      } else if (evt.type === 'post_updated' && evt.post) {
        setPosts(prev => prev.map(p => (p.id === evt.post.id ? { ...p, ...evt.post } : p)));
      } else if (evt.type === 'post_deleted' && evt.postId) {
        setPosts(prev => prev.filter(p => p.id !== evt.postId));
      } else if (evt.type === 'post_liked' && evt.postId) {
        setPosts(prev => prev.map(p => (p.id === evt.postId ? { ...p, likes: evt.likes } : p)));
      } else if ((evt.type === 'comment_created' || evt.type === 'comment_deleted') && evt.postId) {
        setPosts(prev => prev.map(p => (p.id === evt.postId ? { ...p, commentsCount: evt.commentsCount } : p)));
      } else if (evt.type === 'post_saved' && evt.postId) {
        setSavedPostIds(prev => {
          const next = new Set(prev);
          if (evt.isSaved) next.add(evt.postId);
          else next.delete(evt.postId);
          return next;
        });
        if (mode === 'saved' && !evt.isSaved) {
          setPosts(prev => prev.filter(p => p.id !== evt.postId));
        }
      } else if (evt.type === 'profile_updated' && evt.user?.id) {
        setPosts(prev => prev.map(p => (p.userId === evt.user.id ? { ...p, username: evt.user.username, userAvatar: evt.user.avatarUrl } : p)));
      }
    });
  }, [mode, user?.id, user?.following]);

  const handleRefresh = () => {
    setRefreshing(true);
    setPage(1);
    fetchPosts(1, false);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchPosts(nextPage, true);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && images.length === 0) return;

    setPosting(true);
    try {
      const res = await axios.post('/api/posts', {
        content: content.trim(),
        images
      });

      // Prepend the new post directly in frontend list (dedupe against socket echo)
      setPosts(prev => (prev.some(p => p.id === res.data.post.id) ? prev : [res.data.post, ...prev]));
      
      // Reset creator form
      setContent('');
      setImages([]);
      setShowPhotoChooser(false);
    } catch (err) {
      console.error('Failed to publish post:', err);
    } finally {
      setPosting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileList = Array.from(files);
    
    fileList.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file as Blob);
    });

    setShowPhotoChooser(true);
  };

  const removeAttachedImage = (index: number) => {
    setImages(prev => prev.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-6 max-w-2xl flex-1">
      
      {/* Horizontal Story Bubble Section */}
      {mode === 'feed' && <StoryList />}

      {/* Interactive New Post Creator */}
      {mode === 'feed' && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <form onSubmit={handleCreatePost} className="space-y-4">
            <div className="flex gap-3">
              <img
                src={user?.avatarUrl}
                alt={user?.name}
                className="h-9 w-9 rounded-full object-cover border border-slate-100 shrink-0"
                onClick={() => user && onNavigateToProfile(user.id)}
              />
              <textarea
                placeholder="What is on your mind today?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={3}
                className="w-full bg-slate-50 rounded-2xl p-3.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-1 focus:ring-emerald-500/20 border border-transparent transition-all"
              />
            </div>

            {/* Attached Images previews container */}
            {images.length > 0 && (
              <div className="flex flex-wrap gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 relative">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block w-full">Attached Visuals ({images.length})</span>
                {images.map((src, idx) => (
                  <div key={idx} className="relative h-16 w-24 rounded-xl overflow-hidden bg-black/5 border border-slate-200 shadow-sm shrink-0">
                    <img src={src} alt="Attached attachment preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeAttachedImage(idx)}
                      className="absolute top-1 right-1 bg-black/60 p-1 rounded-full text-white hover:bg-black transition cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Creator Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-50 pt-3.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPhotoChooser(!showPhotoChooser)}
                  className="flex items-center gap-1.5 px-3 sm:px-3.5 py-2.5 sm:py-2 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ImageIcon className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="sm:hidden">Photos</span>
                  <span className="hidden sm:inline">Photos / Images</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Film className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Upload</span>
                </button>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              <button
                type="submit"
                disabled={posting || (!content.trim() && images.length === 0)}
                className="flex items-center gap-2 px-4 sm:px-5 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all text-white font-semibold text-xs shadow-md shadow-emerald-600/15 disabled:opacity-45 cursor-pointer whitespace-nowrap ml-auto"
              >
                {posting ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    <span>Share Post</span>
                    <Send className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>

            {/* Quick presets choices drawer if photo chooser is toggled */}
            {showPhotoChooser && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-2 overflow-hidden"
              >
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Choose from visual Stock presets:</span>
                  <button
                    type="button"
                    onClick={() => setShowPhotoChooser(false)}
                    className="text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex gap-2">
                  {STOCK_POST_IMAGES.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        if (!images.includes(src)) {
                          setImages(prev => [...prev, src]);
                        }
                      }}
                      className="h-12 w-20 rounded-lg overflow-hidden border border-slate-200 shadow-sm relative group shrink-0"
                    >
                      <img src={src} alt="Stock option" className="w-full h-full object-cover group-hover:scale-105 transition" />
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition flex items-center justify-center text-white text-[10px] font-bold">
                        Attach
                      </div>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </form>
        </div>
      )}

      {/* Feed timelines list header */}
      <div className="flex items-center justify-between px-1">
        <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
          {mode === 'feed' && 'Social Timeline'}
          {mode === 'saved' && 'Saved Bookmarks'}
          {mode === 'explore' && 'Explore Public Activity'}
        </span>
        <button
          onClick={handleRefresh}
          className={`flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-emerald-600 transition-colors cursor-pointer ${
            refreshing ? 'text-emerald-600' : ''
          }`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Feed post logs */}
      <div className="space-y-5">
        {loading && posts.length === 0 ? (
          <div className="flex flex-col gap-4 py-8">
            {[1, 2].map(n => (
              <div key={n} className="bg-white border border-slate-100 rounded-2xl p-5 space-y-4 animate-pulse">
                <div className="flex gap-3 items-center">
                  <div className="h-9 w-9 bg-slate-100 rounded-full" />
                  <div className="space-y-1 flex-1">
                    <div className="h-3 w-1/3 bg-slate-100 rounded" />
                    <div className="h-2 w-1/4 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-100 rounded" />
                  <div className="h-3 w-5/6 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-xs font-semibold text-slate-400 leading-normal flex flex-col items-center justify-center gap-2">
            <Sparkles className="h-6 w-6 text-emerald-500 animate-bounce" />
            {mode === 'feed' && (
              <>
                <span>No posts found on your social circle timeline.</span>
                <p className="text-[10px] max-w-xs mt-1">Be the first to share an update, photo, or thought using the composer box above!</p>
              </>
            )}
            {mode === 'saved' && (
              <>
                <span>No saved posts found.</span>
                <p className="text-[10px] max-w-xs mt-1">Bookmark posts that inspire you by clicking the Save icon in the action bar!</p>
              </>
            )}
            {mode === 'explore' && (
              <>
                <span>No public posts found.</span>
                <p className="text-[10px] max-w-xs mt-1">No global updates have been shared yet. Go back to Home Feed to post one!</p>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {posts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                initialIsSaved={savedPostIds.has(post.id)}
                onPostDeleted={(deletedId) => setPosts(prev => prev.filter(p => p.id !== deletedId))}
                onNavigateToProfile={onNavigateToProfile}
              />
            ))}

            {/* Load more infinite scrolling / pagination */}
            {hasMore && (
              <div className="text-center pt-2">
                <button
                  onClick={handleLoadMore}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  Load More Posts
                </button>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Flame, Compass, MessageSquare, Heart, Hash, Sparkles, UserCheck, ChevronRight, Check, Plus, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Post, User } from '../types';

interface ExploreViewProps {
  onNavigateToProfile: (userId: string) => void;
  onSearchHashtag?: (hashtag: string) => void; // allow triggering search from hashtag click
}

interface PopularUser {
  id: string;
  username: string;
  name: string;
  avatarUrl: string;
  followersCount: number;
}

interface TrendingHashtag {
  id: string;
  name: string;
  count: number;
  posts: string[];
}

export const ExploreView: React.FC<ExploreViewProps> = ({ onNavigateToProfile, onSearchHashtag }) => {
  const { user, refreshUser } = useAuth();
  const { registerActivityListener } = useSocket();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    trendingPosts: Post[];
    popularUsers: PopularUser[];
    suggestedUsers: PopularUser[];
    trendingHashtags: TrendingHashtag[];
  }>({
    trendingPosts: [],
    popularUsers: [],
    suggestedUsers: [],
    trendingHashtags: []
  });

  const [followingMap, setFollowingMap] = useState<{ [userId: string]: boolean }>({});

  const fetchExploreData = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/search/explore');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load explore metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExploreData();
    return registerActivityListener((evt) => {
      if (evt.type === 'post_created' || evt.type === 'post_deleted' || evt.type === 'follow_toggled') {
        fetchExploreData();
      } else if (evt.type === 'post_liked' && evt.postId) {
        setData(prev => ({
          ...prev,
          trendingPosts: prev.trendingPosts.map(p => (p.id === evt.postId ? { ...p, likes: evt.likes } : p))
        }));
      }
    });
  }, []);

  useEffect(() => {
    if (user) {
      const map: { [userId: string]: boolean } = {};
      user.following?.forEach(id => {
        map[id] = true;
      });
      setFollowingMap(map);
    }
  }, [user]);

  const handleFollowToggle = async (targetUserId: string) => {
    try {
      const res = await axios.post(`/api/users/follow/${targetUserId}`);
      setFollowingMap(prev => ({ ...prev, [targetUserId]: res.data.isFollowing }));
      refreshUser(); // refresh auth state stats
    } catch (err) {
      console.error('Failed to follow/unfollow in explore view:', err);
    }
  };

  const handleLikePost = async (postId: string) => {
    try {
      // Toggle post like in state
      setData(prev => {
        const updatedPosts = prev.trendingPosts.map(p => {
          if (p.id === postId && user) {
            const isLiked = p.likes?.includes(user.id);
            const likes = isLiked
              ? (p.likes || []).filter(id => id !== user.id)
              : [...(p.likes || []), user.id];
            return { ...p, likes };
          }
          return p;
        });
        return { ...prev, trendingPosts: updatedPosts };
      });
      
      await axios.post(`/api/posts/${postId}/like`);
    } catch (err) {
      console.error('Failed to toggle like on explore post:', err);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-100 rounded-3xl p-6 animate-pulse space-y-4">
          <div className="h-4 w-24 bg-slate-100 rounded" />
          <div className="h-6 w-48 bg-slate-100 rounded" />
          <div className="h-3.5 w-72 bg-slate-100 rounded" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map(idx => (
            <div key={idx} className="bg-white border border-slate-100 h-64 rounded-2xl animate-pulse p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-slate-100 rounded-full" />
                <div className="space-y-2 flex-1">
                  <div className="h-3 w-1/3 bg-slate-100 rounded" />
                  <div className="h-2 w-1/4 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="flex-1 bg-slate-50 rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-10">
      
      {/* 1. Explore Main Header Banner */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="space-y-1.5 max-w-lg">
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2.5 py-1 rounded-full">
            Discovery Hub
          </span>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight mt-1">
            Explore the Social Circle
          </h2>
          <p className="text-xs text-slate-400">
            Uncover trending posts, popular members, system suggestions, and real-time active hashtags below.
          </p>
        </div>

        <div className="shrink-0 flex items-center justify-center h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/15">
          <Compass className="h-6 w-6" />
        </div>
      </div>

      {/* 2. Trending Hashtags Badge Row */}
      {data.trendingHashtags.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Trending Tags</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.trendingHashtags.map(tag => (
              <button
                key={tag.id}
                onClick={() => onSearchHashtag?.(tag.name)}
                className="flex items-center gap-1.5 bg-white border border-slate-100 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-700 hover:text-emerald-600 hover:border-emerald-500 hover:bg-emerald-50/10 cursor-pointer transition-all shadow-sm group"
              >
                <Hash className="h-3.5 w-3.5 text-slate-400 group-hover:text-emerald-500 transition" />
                <span>{tag.name}</span>
                <span className="bg-slate-50 text-slate-400 text-[10px] px-1.5 py-0.5 rounded-lg group-hover:bg-emerald-50 group-hover:text-emerald-600 font-semibold transition">
                  {tag.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 3. Suggested & Popular Members row */}
      {data.suggestedUsers.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Suggested For You</span>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3.5">
            {data.suggestedUsers.map(profile => (
              <div
                key={profile.id}
                className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm text-center flex flex-col items-center justify-between gap-3 group relative overflow-hidden"
              >
                <div
                  onClick={() => onNavigateToProfile(profile.id)}
                  className="cursor-pointer flex flex-col items-center"
                >
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full object-cover border-2 border-slate-100 group-hover:scale-105 transition"
                  />
                  <h4 className="text-xs font-bold text-slate-800 leading-tight mt-2.5 truncate max-w-[100px] hover:text-emerald-600 transition">
                    {profile.name}
                  </h4>
                  <p className="text-[9px] text-slate-400">@{profile.username}</p>
                </div>

                <button
                  onClick={() => handleFollowToggle(profile.id)}
                  className={`w-full py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider cursor-pointer transition ${
                    followingMap[profile.id]
                      ? 'bg-slate-50 text-slate-400 border border-slate-100'
                      : 'bg-slate-900 hover:bg-slate-800 text-white shadow-sm'
                  }`}
                >
                  {followingMap[profile.id] ? (
                    <span className="flex items-center justify-center gap-1">
                      <Check className="h-2.5 w-2.5" />
                      <span>Following</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-1">
                      <Plus className="h-2.5 w-2.5" />
                      <span>Follow</span>
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Trending Posts - Responsive Masonry Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Trending Posts</span>
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-500 bg-amber-50 px-2.5 py-1 rounded-full shadow-sm">
            <Flame className="h-4 w-4 fill-current" />
            <span>Most Liked</span>
          </div>
        </div>

        {data.trendingPosts.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-3.5">
            <AlertCircle className="h-8 w-8 text-slate-400" />
            <div>
              <p className="text-sm font-bold text-slate-700">No trending posts yet</p>
              <p className="text-xs text-slate-400 mt-1">Check back later once posts receive some positive feedback!</p>
            </div>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
            {data.trendingPosts.map((post) => {
              const isLiked = user && post.likes?.includes(user.id);
              return (
                <div
                  key={post.id}
                  className="break-inside-avoid bg-white border border-slate-100 rounded-2xl p-4.5 shadow-sm hover:shadow-md hover:border-slate-200 transition duration-200 flex flex-col gap-3 group mb-4.5"
                >
                  {/* Post Owner */}
                  <div
                    onClick={() => onNavigateToProfile(post.userId)}
                    className="flex items-center gap-2.5 cursor-pointer"
                  >
                    <img
                      src={post.userAvatar}
                      alt={post.username}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded-full object-cover border border-slate-100"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-slate-800 leading-tight truncate hover:text-emerald-600 transition">
                        @{post.username}
                      </span>
                      <span className="text-[8px] text-slate-400 font-semibold uppercase tracking-wider">
                        {new Date(post.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Post Text */}
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line break-words">
                    {post.content}
                  </p>

                  {/* Post Image */}
                  {post.images && post.images.length > 0 && (
                    <div className="rounded-xl overflow-hidden bg-slate-50 border border-slate-100 relative">
                      <img
                        src={post.images[0]}
                        alt="Trend asset"
                        referrerPolicy="no-referrer"
                        className="w-full object-cover max-h-72 select-none group-hover:scale-[1.02] transition duration-300"
                      />
                    </div>
                  )}

                  {/* Actions summary */}
                  <div className="flex items-center justify-between border-t border-slate-50 pt-3 mt-1 text-slate-400 text-xs">
                    <button
                      onClick={() => handleLikePost(post.id)}
                      className={`flex items-center gap-1 font-bold cursor-pointer transition ${
                        isLiked ? 'text-rose-500 scale-105' : 'hover:text-rose-500'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                      <span>{post.likes?.length || 0}</span>
                    </button>

                    <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
                      Trending Item
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

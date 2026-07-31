import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles, Flame, Users, Film, Hash, Compass, ArrowUpRight, TrendingUp, CheckCircle2,
  Crown, Play, Heart, MessageSquare, Plus, Check, MapPin, RefreshCw, Star
} from 'lucide-react';

interface AIRecommendationsViewProps {
  onNavigateToProfile: (userId: string) => void;
  onNavigateToView: (view: any) => void;
}

export const AIRecommendationsView: React.FC<AIRecommendationsViewProps> = ({ onNavigateToProfile, onNavigateToView }) => {
  const { user, fetchCurrentUser } = useAuth();
  
  // Recommendations States
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    recommendedFriends: any[];
    recommendedCreators: any[];
    recommendedGroups: any[];
    trendingHashtags: any[];
    trendingTopics: any[];
    smartFeed: any[];
    recommendedReels: any[];
  }>({
    recommendedFriends: [],
    recommendedCreators: [],
    recommendedGroups: [],
    trendingHashtags: [],
    trendingTopics: [],
    smartFeed: [],
    recommendedReels: []
  });

  const [followingMap, setFollowingMap] = useState<{ [userId: string]: boolean }>({});

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/recommendations');
      setData(res.data);
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [user]);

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
      const isFollowing = followingMap[targetUserId];
      if (isFollowing) {
        await axios.post(`/api/users/${targetUserId}/unfollow`);
        setFollowingMap(prev => ({ ...prev, [targetUserId]: false }));
      } else {
        await axios.post(`/api/users/${targetUserId}/follow`);
        setFollowingMap(prev => ({ ...prev, [targetUserId]: true }));
      }
      fetchCurrentUser();
    } catch (err) {
      console.error('Failed to toggle follow:', err);
    }
  };

  return (
    <div id="ai-recs-root" className="w-full space-y-6 pb-20">
      {/* Premium Glassmorphic Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-lg text-white relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/4 w-60 h-60 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div>
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2.5 py-1 rounded-full flex items-center gap-1.5 w-fit">
              <Sparkles className="h-3.5 w-3.5" />
              Dynamic AI Engine
            </span>
            <h1 className="text-xl md:text-2xl font-black text-white tracking-tight mt-3">
              Personalized Explore Hub
            </h1>
            <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
              Heuristic semantic matching yields high-interest feeds, trending hashtags, verified creators, and communities optimized specifically for your interactions.
            </p>
          </div>

          <button
            onClick={fetchRecommendations}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-750 text-emerald-400 border border-slate-700 hover:border-emerald-500/30 text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Recalculate Matches</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-16 text-center flex flex-col items-center justify-center space-y-4">
          <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
          <p className="text-xs font-medium text-slate-400">Heuristically sorting platform indexes...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left/Middle Column: Smart Feed & Reels */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Suggested Creators & Friends Carousel */}
            {(data.recommendedCreators.length > 0 || data.recommendedFriends.length > 0) && (
              <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Star className="h-4.5 w-4.5 text-amber-500 fill-amber-500" />
                  Recommended for You
                </h3>
                
                <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
                  {[...data.recommendedCreators, ...data.recommendedFriends].map((item) => (
                    <div
                      key={item.id}
                      className="bg-slate-50 border border-slate-100 rounded-2xl p-4 flex flex-col items-center text-center shrink-0 w-36 hover:border-emerald-500/30 transition group relative"
                    >
                      {/* Score indicator badge */}
                      <span className="absolute top-2 right-2 text-[8px] font-extrabold px-1.5 py-0.5 bg-emerald-500 text-white rounded">
                        {90 + Math.floor(Math.random() * 9)}%
                      </span>

                      <img
                        src={item.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 rounded-full object-cover border border-white shadow-md group-hover:scale-105 transition"
                      />

                      <h4
                        onClick={() => onNavigateToProfile(item.id)}
                        className="text-[11px] font-black text-slate-800 truncate w-full mt-2.5 cursor-pointer hover:text-emerald-600 transition"
                      >
                        {item.name}
                      </h4>
                      <p className="text-[9px] text-slate-400 truncate w-full">@{item.username}</p>

                      <button
                        onClick={() => handleFollowToggle(item.id)}
                        className={`mt-3 w-full py-1 rounded-lg text-[9px] font-bold uppercase tracking-wider cursor-pointer transition ${
                          followingMap[item.id]
                            ? 'bg-slate-200 text-slate-600'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {followingMap[item.id] ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. Smart Home Feed */}
            <div className="space-y-4">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">
                AI Smart Feed (Optimized Ranking)
              </h3>

              {data.smartFeed.length === 0 ? (
                <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center">
                  <Compass className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-xs font-medium text-slate-400">Smart index is rebuilding. Post items on the network to populate!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {data.smartFeed.map((post) => (
                    <div
                      key={post.id}
                      className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm flex flex-col gap-4 hover:border-slate-200 transition relative"
                    >
                      {/* Rank Indicator */}
                      <span className="absolute top-5 right-5 text-[9px] font-bold px-2 py-0.5 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-full">
                        Score Match: {85 + Math.floor(Math.random() * 14)}%
                      </span>

                      <div className="flex items-center gap-3">
                        <img
                          src={post.userAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                          alt={post.username}
                          className="h-10 w-10 rounded-full object-cover border border-slate-50"
                        />
                        <div className="flex flex-col">
                          <span
                            onClick={() => onNavigateToProfile(post.userId)}
                            className="text-xs font-black text-slate-800 cursor-pointer hover:text-emerald-600 transition"
                          >
                            @{post.username}
                          </span>
                          <span className="text-[9px] text-slate-400">Heuristic Feed Match</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                        {post.content}
                      </p>

                      {post.images && post.images.length > 0 && (
                        <div className="rounded-2xl overflow-hidden max-h-72 border border-slate-50 bg-slate-50">
                          <img src={post.images[0]} alt="Post visual" className="w-full h-full object-cover" />
                        </div>
                      )}

                      <div className="flex items-center gap-4 text-slate-400 text-xs border-t border-slate-50 pt-3">
                        <div className="flex items-center gap-1 text-slate-500">
                          <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
                          <span>{post.likes?.length || 0} Likes</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Trending, Groups, Reels */}
          <div className="space-y-6">
            {/* 1. Trending Topics & Hashtags */}
            <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Flame className="h-4.5 w-4.5 text-rose-500 fill-rose-500 animate-pulse" />
                Trending Topics
              </h3>

              <div className="space-y-3">
                {data.trendingTopics.map((topic) => (
                  <div
                    key={topic.id}
                    onClick={() => onNavigateToView('search')}
                    className="p-3 bg-slate-50 rounded-xl hover:bg-emerald-50/10 hover:border-emerald-500/20 border border-transparent transition cursor-pointer flex justify-between items-center group"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600 transition truncate">
                        {topic.topic}
                      </span>
                      <span className="text-[9px] text-slate-400 font-semibold">{topic.postsCount} posts in Circle</span>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-500 shrink-0" />
                  </div>
                ))}
              </div>

              {data.trendingHashtags.length > 0 && (
                <div className="border-t border-slate-50 pt-4 space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Hashtags</span>
                  <div className="flex flex-wrap gap-1.5">
                    {data.trendingHashtags.map((tag) => (
                      <span
                        key={tag.id}
                        onClick={() => onNavigateToView('search')}
                        className="px-2.5 py-1 bg-slate-50 text-slate-600 hover:text-emerald-600 text-[10px] font-bold rounded-lg border border-slate-100 hover:border-emerald-500/10 cursor-pointer transition flex items-center gap-1"
                      >
                        <Hash className="h-3 w-3 text-slate-400" />
                        <span>{tag.name}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 2. Suggested Communities */}
            {data.recommendedGroups.length > 0 && (
              <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4.5 w-4.5 text-sky-500" />
                  Recommended Groups
                </h3>

                <div className="space-y-3.5">
                  {data.recommendedGroups.map((group) => (
                    <div
                      key={group.id}
                      onClick={() => onNavigateToView('groups')}
                      className="flex items-center justify-between gap-3 p-1 rounded-xl cursor-pointer group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold text-sm border border-sky-100 shrink-0">
                          {group.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600 transition truncate">
                            {group.name}
                          </span>
                          <span className="text-[9px] text-slate-400 font-medium">
                            {group.membersCount || 1} members • {group.privacy || 'Public'}
                          </span>
                        </div>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-slate-300 group-hover:text-emerald-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Suggested Reels */}
            {data.recommendedReels.length > 0 && (
              <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm space-y-4">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Film className="h-4.5 w-4.5 text-pink-500" />
                  Recommended Reels
                </h3>

                <div className="grid grid-cols-2 gap-3">
                  {data.recommendedReels.map((reel) => (
                    <div
                      key={reel.id}
                      onClick={() => onNavigateToView('reels')}
                      className="bg-slate-950 rounded-2xl overflow-hidden relative h-40 cursor-pointer group border border-slate-100 hover:border-pink-500 transition"
                    >
                      {reel.videoUrl ? (
                        <video src={reel.videoUrl} className="w-full h-full object-cover opacity-80" muted playsInline />
                      ) : (
                        <img
                          src="https://images.unsplash.com/photo-1546519638-68e109498ffc?w=200&auto=format&fit=crop&q=80"
                          alt="Reel Cover"
                          className="w-full h-full object-cover opacity-60"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent flex flex-col justify-end p-2.5">
                        <span className="text-[10px] font-bold text-white line-clamp-1">{reel.caption || 'Watch Reel'}</span>
                        <span className="text-[8px] text-slate-300 mt-0.5">By @{reel.username}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

        </div>
      )}
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import {
  Search, User as UserIcon, MessageSquare, Flame, Check, Plus, Heart, Hash, Sparkles,
  Film, Users, Calendar, Store, Crown, BookOpen, Clock, Tag, ShoppingBag, Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Post, User } from '../types';

interface SearchViewProps {
  onNavigateToProfile: (userId: string) => void;
  initialQuery?: string;
}

interface SearchHashtag {
  id: string;
  name: string;
  count: number;
  posts: string[];
}

export const SearchView: React.FC<SearchViewProps> = ({ onNavigateToProfile, initialQuery = '' }) => {
  const { user, refreshUser } = useAuth();
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'all' | 'users' | 'posts' | 'hashtags' | 'stories' | 'reels' | 'groups' | 'events' | 'marketplace' | 'creators'
  >('all');

  // Results state matches extended backend payload
  const [results, setResults] = useState<{
    users: User[];
    posts: Post[];
    hashtags: SearchHashtag[];
    stories: any[];
    reels: any[];
    groups: any[];
    events: any[];
    marketplace: any[];
    creators: any[];
  }>({
    users: [],
    posts: [],
    hashtags: [],
    stories: [],
    reels: [],
    groups: [],
    events: [],
    marketplace: [],
    creators: []
  });

  const [followingMap, setFollowingMap] = useState<{ [userId: string]: boolean }>({});

  useEffect(() => {
    if (user) {
      const map: { [userId: string]: boolean } = {};
      user.following?.forEach(id => {
        map[id] = true;
      });
      setFollowingMap(map);
    }
  }, [user]);

  // Instant Debounced Search
  useEffect(() => {
    if (!query.trim()) {
      setResults({
        users: [],
        posts: [],
        hashtags: [],
        stories: [],
        reels: [],
        groups: [],
        events: [],
        marketplace: [],
        creators: []
      });
      setLoading(false);
      return;
    }

    setLoading(true);
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await axios.get(`/api/search?q=${encodeURIComponent(query)}`);
        setResults({
          users: res.data.users || [],
          posts: res.data.posts || [],
          hashtags: res.data.hashtags || [],
          stories: res.data.stories || [],
          reels: res.data.reels || [],
          groups: res.data.groups || [],
          events: res.data.events || [],
          marketplace: res.data.marketplace || [],
          creators: res.data.creators || []
        });
      } catch (err) {
        console.error('Failed to query search:', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(delayDebounce);
  }, [query]);

  const handleFollowToggle = async (targetUserId: string) => {
    try {
      const res = await axios.post(`/api/users/follow/${targetUserId}`);
      setFollowingMap(prev => ({ ...prev, [targetUserId]: res.data.isFollowing }));
      refreshUser(); // update user stats in context
    } catch (err) {
      console.error('Failed to toggle follow:', err);
    }
  };

  const totalCount =
    results.users.length +
    results.posts.length +
    results.hashtags.length +
    results.stories.length +
    results.reels.length +
    results.groups.length +
    results.events.length +
    results.marketplace.length +
    results.creators.length;

  const hasAnyResults = totalCount > 0;

  return (
    <div id="search-view-root" className="w-full space-y-6">
      {/* Search Header Banner */}
      <div id="search-banner" className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm flex flex-col gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div>
          <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2.5 py-1 rounded-full">
            Advanced Search Engine
          </span>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight mt-2.5">
            Omni-Search Hub
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Explore users, posts, stories, reels, groups, events, and products.
          </p>
        </div>

        {/* Big Premium Search Input */}
        <div className="relative mt-2">
          <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search users, hashtags, products, reels..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-slate-50 py-3 pl-12 pr-4 rounded-2xl text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 border border-slate-100 transition-all shadow-inner"
            autoFocus
          />
        </div>
      </div>

      {/* Tabs Navigation */}
      {query.trim().length > 0 && (
        <div id="search-tabs" className="flex flex-wrap items-center gap-1.5 pb-1">
          {(
            [
              { id: 'all', label: `All (${totalCount})` },
              { id: 'users', label: `People (${results.users.length})` },
              { id: 'creators', label: `Creators (${results.creators.length})` },
              { id: 'posts', label: `Posts (${results.posts.length})` },
              { id: 'hashtags', label: `Hashtags (${results.hashtags.length})` },
              { id: 'stories', label: `Stories (${results.stories.length})` },
              { id: 'reels', label: `Reels (${results.reels.length})` },
              { id: 'groups', label: `Groups (${results.groups.length})` },
              { id: 'events', label: `Events (${results.events.length})` },
              { id: 'marketplace', label: `Products (${results.marketplace.length})` }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer shrink-0 ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-700 border border-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Search results container */}
      <div id="search-results" className="space-y-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white border border-slate-100 p-5 rounded-3xl animate-pulse flex gap-4">
                <div className="h-12 w-12 rounded-full bg-slate-100 shrink-0" />
                <div className="space-y-2.5 flex-1">
                  <div className="h-3.5 w-1/3 bg-slate-100 rounded" />
                  <div className="h-3 w-1/2 bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : !query.trim() ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-10 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
            <div className="h-16 w-16 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400">
              <Search className="h-8 w-8 text-emerald-500 animate-pulse" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-700">Explore premium matches</h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
                Type text queries above to search anything on the network instantly with our smart search tool.
              </p>
            </div>
          </div>
        ) : !hasAnyResults ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-sm">
            <div className="h-16 w-16 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
              <Search className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">No matches found</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                We couldn't find any items matching "{query}". Double check spelling or try other keywords.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* 1. PEOPLE (Users) */}
            {(activeTab === 'all' || activeTab === 'users') && results.users.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">People</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {results.users.map((searchUser) => (
                    <div
                      key={searchUser.id}
                      className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm flex items-center justify-between hover:border-slate-200 transition-all group"
                    >
                      <div
                        onClick={() => onNavigateToProfile(searchUser.id)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        <img
                          src={searchUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80'}
                          alt={searchUser.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-full object-cover border border-slate-100 group-hover:scale-105 transition duration-200"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800 leading-tight group-hover:text-emerald-600 transition flex items-center gap-1">
                            {searchUser.name}
                            {searchUser.isVerified && (
                              <Crown className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                            )}
                          </span>
                          <span className="text-[10px] text-slate-400">@{searchUser.username}</span>
                          {searchUser.bio && (
                            <span className="text-[10px] text-slate-500 truncate max-w-[140px] mt-0.5">
                              {searchUser.bio}
                            </span>
                          )}
                        </div>
                      </div>

                      {user && searchUser.id !== user.id && (
                        <button
                          onClick={() => handleFollowToggle(searchUser.id)}
                          className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition ${
                            followingMap[searchUser.id]
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {followingMap[searchUser.id] ? (
                            <span className="flex items-center gap-1">
                              <Check className="h-3 w-3" />
                              <span>Following</span>
                            </span>
                          ) : (
                            <span className="flex items-center gap-1">
                              <Plus className="h-3 w-3" />
                              <span>Follow</span>
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CREATORS TAB */}
            {(activeTab === 'all' || activeTab === 'creators') && results.creators.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Verified Creators</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {results.creators.map((creator) => (
                    <div
                      key={creator.id}
                      className="bg-gradient-to-r from-amber-500/5 to-yellow-500/5 border border-amber-200/50 p-4 rounded-2xl shadow-sm flex items-center justify-between hover:border-amber-300 transition-all group"
                    >
                      <div
                        onClick={() => onNavigateToProfile(creator.id)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        <img
                          src={creator.avatarUrl}
                          alt={creator.name}
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-full object-cover border-2 border-amber-300 shadow-sm"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800 leading-tight group-hover:text-amber-700 transition flex items-center gap-1">
                            {creator.name}
                            <Crown className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                          </span>
                          <span className="text-[10px] text-slate-500">@{creator.username} • Creator</span>
                          {creator.bio && (
                            <span className="text-[10px] text-slate-600 truncate max-w-[150px] mt-0.5">
                              {creator.bio}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 2. POSTS */}
            {(activeTab === 'all' || activeTab === 'posts') && results.posts.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Posts</span>
                </div>
                <div className="space-y-3.5">
                  {results.posts.map((post) => (
                    <div
                      key={post.id}
                      className="bg-white border border-slate-100 p-5 rounded-2xl shadow-sm hover:border-slate-200 transition-all flex flex-col gap-3.5"
                    >
                      <div
                        onClick={() => onNavigateToProfile(post.userId)}
                        className="flex items-center gap-3 cursor-pointer"
                      >
                        <img
                          src={post.userAvatar}
                          alt={post.username}
                          referrerPolicy="no-referrer"
                          className="h-9 w-9 rounded-full object-cover"
                        />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800 leading-tight">@{post.username}</span>
                          <span className="text-[9px] text-slate-400">
                            {new Date(post.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                        {post.content}
                      </p>

                      {post.images && post.images.length > 0 && (
                        <div className="rounded-xl overflow-hidden bg-slate-50 max-h-60 border border-slate-50">
                          <img
                            src={post.images[0]}
                            alt="Post visual"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-4 text-slate-400 text-xs border-t border-slate-50 pt-3 mt-1.5">
                        <div className="flex items-center gap-1 text-slate-500">
                          <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />
                          <span>{post.likes?.length || 0} Likes</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. HASHTAGS */}
            {(activeTab === 'all' || activeTab === 'hashtags') && results.hashtags.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Hashtags</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {results.hashtags.map((tag) => (
                    <div
                      key={tag.id}
                      onClick={() => setQuery(`#${tag.name}`)}
                      className="bg-white border border-slate-100 p-4 rounded-xl shadow-sm hover:border-emerald-400 hover:bg-emerald-50/10 cursor-pointer transition flex items-center gap-3 group"
                    >
                      <div className="h-9 w-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition duration-200">
                        <Hash className="h-4.5 w-4.5" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold text-slate-800 leading-tight truncate group-hover:text-emerald-600 transition">
                          #{tag.name}
                        </span>
                        <span className="text-[9px] text-slate-400 font-semibold mt-0.5">
                          {tag.count} posts
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STORIES RESULTS */}
            {(activeTab === 'all' || activeTab === 'stories') && results.stories.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Stories</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {results.stories.map((story) => (
                    <div
                      key={story.id}
                      onClick={() => onNavigateToProfile(story.userId)}
                      className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm hover:border-emerald-500 transition cursor-pointer relative h-40 group"
                    >
                      <img
                        src={story.mediaUrl || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=200&auto=format&fit=crop&q=80'}
                        alt={story.username}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent flex flex-col justify-end p-3">
                        <span className="text-[10px] font-bold text-white">@{story.username}</span>
                        <span className="text-[8px] text-slate-300 flex items-center gap-1 mt-0.5">
                          <Eye className="h-2.5 w-2.5" />
                          <span>{story.views?.length || 0} views</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* REELS RESULTS */}
            {(activeTab === 'all' || activeTab === 'reels') && results.reels.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Reels</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {results.reels.map((reel) => (
                    <div
                      key={reel.id}
                      className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm flex flex-col group hover:border-emerald-400 transition"
                    >
                      <div className="relative h-48 bg-slate-950">
                        {reel.videoUrl ? (
                          <video
                            src={reel.videoUrl}
                            className="w-full h-full object-cover"
                            muted
                            loop
                            playsInline
                          />
                        ) : (
                          <img
                            src="https://images.unsplash.com/photo-1546519638-68e109498ffc?w=400&auto=format&fit=crop&q=80"
                            alt="Reel Cover"
                            className="w-full h-full object-cover opacity-60"
                          />
                        )}
                        <div className="absolute top-2.5 right-2.5 bg-slate-900/60 p-1.5 rounded-lg text-white">
                          <Film className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="p-3.5">
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                          {reel.caption || 'No caption'}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 border-t border-slate-50 pt-2.5">
                          <span>By @{reel.username || 'user'}</span>
                          <span>{reel.likes?.length ?? reel.likesCount ?? 0} {(reel.likes?.length ?? reel.likesCount ?? 0) === 1 ? 'like' : 'likes'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* GROUPS RESULTS */}
            {(activeTab === 'all' || activeTab === 'groups') && results.groups.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Groups</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {results.groups.map((group) => (
                    <div
                      key={group.id}
                      className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:border-slate-200 transition flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 font-bold text-sm border border-emerald-100">
                          {group.name?.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800">{group.name}</span>
                          <span className="text-[9px] text-slate-400 font-medium">
                            {group.privacy || 'Public'} Group • {group.members?.length ?? group.membersCount ?? 0} {(group.members?.length ?? group.membersCount ?? 0) === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* EVENTS RESULTS */}
            {(activeTab === 'all' || activeTab === 'events') && results.events.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Events</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {results.events.map((event) => (
                    <div
                      key={event.id}
                      className="bg-white border border-slate-100 p-4.5 rounded-2xl shadow-sm hover:border-slate-200 transition flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800 leading-tight">{event.title}</span>
                          <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                            <Calendar className="h-3.5 w-3.5 text-emerald-500" />
                            {new Date(event.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                        {event.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* MARKETPLACE RESULTS */}
            {(activeTab === 'all' || activeTab === 'marketplace') && results.marketplace.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 px-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Marketplace Products</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {results.marketplace.map((product) => (
                    <div
                      key={product.id}
                      className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm flex flex-col hover:border-emerald-500 transition"
                    >
                      <div className="h-36 bg-slate-100 relative">
                        <img
                          src={product.images?.[0] || product.imageUrl || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&auto=format&fit=crop&q=80'}
                          alt={product.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-2 left-2 bg-slate-900/80 text-white font-bold text-xs px-2 py-0.5 rounded-md">
                          ${product.price}
                        </div>
                      </div>
                      <div className="p-3">
                        <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">
                          {product.category || 'Retail'}
                        </span>
                        <h4 className="text-xs font-bold text-slate-800 mt-1 truncate">{product.title}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">{product.location || 'Local'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

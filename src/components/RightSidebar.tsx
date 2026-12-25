import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { User, Sparkles, TrendingUp, Users, Zap, Heart, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';

interface RightSidebarProps {
  onNavigateToProfile: (userId: string) => void;
  onSelectHashtag?: (hashtag: string) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({ onNavigateToProfile, onSelectHashtag }) => {
  const { user, refreshUser } = useAuth();
  const { registerActivityListener } = useSocket();
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [followingStates, setFollowingStates] = useState<{ [key: string]: boolean }>({});
  const [trendingHashtags, setTrendingHashtags] = useState<{ tag: string; shares: string }[]>([]);
  const [recentActivities, setRecentActivities] = useState<{ id: string; type: string; userId: string; text: string; createdAt: string }[]>([]);

  const fetchActivity = async () => {
    try {
      const res = await axios.get('/api/notifications/activity');
      setRecentActivities(res.data.activities || []);
      setTrendingHashtags(res.data.trendingHashtags || []);
    } catch (err) {
      console.error('Failed to load recent circle activity:', err);
    }
  };

  const formatRelativeTime = (iso: string) => {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return 'just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const fetchSuggestions = async () => {
    try {
      const res = await axios.get('/api/users/search');
      setSuggestions(res.data.users || []);
      
      // Initialize follow states
      const states: { [key: string]: boolean } = {};
      res.data.users?.forEach((u: any) => {
        states[u.id] = user?.following?.includes(u.id) || u.followers?.includes(user?.id) || false;
      });
      setFollowingStates(states);
    } catch (err) {
      console.error('Failed to load user suggestions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchSuggestions();
      fetchActivity();
    }
  }, [user?.id]);

  // Keep follow button states synced whenever global user.following updates
  useEffect(() => {
    if (!user) return;
    setFollowingStates(prev => {
      const next: { [key: string]: boolean } = { ...prev };
      suggestions.forEach((u: any) => {
        next[u.id] = user.following?.includes(u.id) || false;
      });
      return next;
    });
  }, [user?.following, suggestions]);

  // Live refresh activity feed, hashtags, and follow states on any social event
  useEffect(() => {
    if (!user) return;
    return registerActivityListener((evt) => {
      if (['post_created', 'post_deleted', 'post_liked', 'comment_created', 'comment_deleted', 'story_created', 'story_deleted', 'follow_toggled', 'reel_liked', 'reel_commented'].includes(evt.type)) {
        fetchActivity();
      }
      if (evt.type === 'follow_toggled' && evt.actorId === user.id) {
        setFollowingStates(prev => ({ ...prev, [evt.targetUserId]: evt.isFollowing }));
      }
      if (evt.type === 'profile_updated' && evt.user?.id) {
        setSuggestions(prev => prev.map(u => (u.id === evt.user.id ? { ...u, ...evt.user } : u)));
      }
    });
  }, [user?.id]);

  const handleFollowToggle = async (targetUserId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentFollowed = followingStates[targetUserId];
    setFollowingStates(prev => ({ ...prev, [targetUserId]: !currentFollowed }));

    try {
      const res = await axios.post(`/api/users/follow/${targetUserId}`);
      setFollowingStates(prev => ({ ...prev, [targetUserId]: res.data.isFollowing }));
      refreshUser();
    } catch (err) {
      console.error('Failed to toggle follow status:', err);
      // rollback
      setFollowingStates(prev => ({ ...prev, [targetUserId]: currentFollowed }));
    }
  };

  return (
    <aside className="w-80 shrink-0 hidden lg:flex flex-col gap-6 sticky top-[88px] self-start max-h-[calc(100vh-112px)] overflow-y-auto overscroll-contain pr-1 pb-4">
      
      {/* 1. Suggested Users Card */}
      <div className="shrink-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-50">
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-emerald-600" />
            <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Suggested For You</span>
          </div>
          <button onClick={fetchSuggestions} className="text-[10px] font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer">
            Refresh
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {loading ? (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3].map(n => (
                <div key={n} className="flex gap-3 items-center">
                  <div className="h-8 w-8 rounded-full bg-slate-100" />
                  <div className="flex-1 space-y-1">
                    <div className="h-2.5 w-2/3 bg-slate-100 rounded" />
                    <div className="h-2 w-1/2 bg-slate-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-4 text-[11px] text-slate-400">
              No new user suggestions at this time.
            </div>
          ) : (
            suggestions.slice(0, 3).map(targetUser => (
              <div
                key={targetUser.id}
                onClick={() => onNavigateToProfile(targetUser.id)}
                className="flex items-center justify-between group cursor-pointer hover:bg-slate-50 -mx-2 p-2 rounded-xl transition duration-150"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={targetUser.avatarUrl}
                    alt={targetUser.name}
                    className="h-8 w-8 rounded-full object-cover border border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-800 truncate group-hover:text-emerald-600 transition">
                      {targetUser.name}
                    </h4>
                    <p className="text-[10px] text-slate-400 truncate">
                      @{targetUser.username}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleFollowToggle(targetUser.id, e)}
                  className={`px-3 py-1 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                    followingStates[targetUser.id]
                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  {followingStates[targetUser.id] ? 'Following' : 'Follow'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Trending Hashtags */}
      <div className="shrink-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 pb-3.5 border-b border-slate-50">
          <TrendingUp className="h-4.5 w-4.5 text-emerald-600" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Trending Hashtags</span>
        </div>
        <div className="mt-4 space-y-3.5">
          {trendingHashtags.length === 0 ? (
            <div className="text-center py-3 text-[11px] text-slate-400">
              No trending hashtags yet. Add #tags to a post!
            </div>
          ) : (
            trendingHashtags.map((hashtag, idx) => (
              <div
                key={idx}
                onClick={() => onSelectHashtag?.(hashtag.tag)}
                className="flex items-center justify-between group cursor-pointer hover:bg-slate-50 -mx-2 p-2 rounded-xl transition duration-150"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-800 group-hover:text-emerald-600 transition truncate block">
                    {hashtag.tag}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium block">
                    {hashtag.shares}
                  </span>
                </div>
                <Zap className="h-3.5 w-3.5 text-slate-300 group-hover:text-emerald-500 transition shrink-0" />
              </div>
            ))
          )}
        </div>
      </div>

      {/* 3. Recent Activity Tracker */}
      <div className="shrink-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 pb-3.5 border-b border-slate-50">
          <Sparkles className="h-4.5 w-4.5 text-emerald-600" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Recent Circle Events</span>
        </div>
        <div className="mt-4 space-y-4">
          {recentActivities.length === 0 ? (
            <div className="text-center py-3 text-[11px] text-slate-400">
              No recent activity yet. Create a post or story!
            </div>
          ) : (
            recentActivities.map((activity) => (
              <div
                key={activity.id}
                onClick={() => activity.userId && onNavigateToProfile(activity.userId)}
                className="flex gap-2.5 items-start text-[11px] leading-relaxed cursor-pointer hover:bg-slate-50 -mx-2 px-2 py-1 rounded-lg transition"
              >
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                <div className="flex-1 text-slate-600">
                  <span>{activity.text}</span>
                  <span className="text-[9px] text-slate-400 ml-1.5 whitespace-nowrap">{formatRelativeTime(activity.createdAt)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

    </aside>
  );
};

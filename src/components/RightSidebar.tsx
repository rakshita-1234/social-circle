import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { User, Sparkles, TrendingUp, Users, Zap, Heart, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';

interface RightSidebarProps {
  onNavigateToProfile: (userId: string) => void;
  onSelectHashtag?: (hashtag: string) => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({ onNavigateToProfile, onSelectHashtag }) => {
  const { user } = useAuth();
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [followingStates, setFollowingStates] = useState<{ [key: string]: boolean }>({});

  const TRENDING_HASHTAGS = [
    { tag: '#CreativeDesign', shares: '14.5k shares' },
    { tag: '#TailwindCSSv4', shares: '8.2k shares' },
    { tag: '#TypeScript19', shares: '6.4k shares' },
    { tag: '#WebDevelopment', shares: '5.1k shares' },
    { tag: '#Minimalism', shares: '3.9k shares' },
  ];

  const RECENT_ACTIVITIES = [
    { type: 'story', text: 'Sarah Jenkins updated her design showcase story.', time: '5m ago' },
    { type: 'like', text: 'Marcus liked your latest portfolio post.', time: '14m ago' },
    { type: 'comment', text: 'Elena Carter commented on your visual layout.', time: '1h ago' },
    { type: 'follow', text: 'Lucas Vance started following your design log.', time: '3h ago' },
  ];

  const fetchSuggestions = async () => {
    try {
      const res = await axios.get('/api/users/search');
      setSuggestions(res.data.users || []);
      
      // Initialize follow states
      const states: { [key: string]: boolean } = {};
      res.data.users?.forEach((u: any) => {
        states[u.id] = u.followers?.includes(user?.id) || false;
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
    }
  }, [user]);

  const handleFollowToggle = async (targetUserId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const currentFollowed = followingStates[targetUserId];
    setFollowingStates(prev => ({ ...prev, [targetUserId]: !currentFollowed }));

    try {
      await axios.post(`/api/users/follow/${targetUserId}`);
    } catch (err) {
      console.error('Failed to toggle follow status:', err);
      // rollback
      setFollowingStates(prev => ({ ...prev, [targetUserId]: currentFollowed }));
    }
  };

  return (
    <aside className="w-80 shrink-0 hidden lg:flex flex-col gap-6 sticky top-20 self-start">
      
      {/* 1. Suggested Users Card */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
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
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 pb-3.5 border-b border-slate-50">
          <TrendingUp className="h-4.5 w-4.5 text-emerald-600" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Trending Hashtags</span>
        </div>
        <div className="mt-4 space-y-3.5">
          {TRENDING_HASHTAGS.map((hashtag, idx) => (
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
          ))}
        </div>
      </div>

      {/* 3. Recent Activity Tracker */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2 pb-3.5 border-b border-slate-50">
          <Sparkles className="h-4.5 w-4.5 text-emerald-600" />
          <span className="text-xs font-bold uppercase tracking-widest text-slate-700">Recent Circle Events</span>
        </div>
        <div className="mt-4 space-y-4">
          {RECENT_ACTIVITIES.map((activity, idx) => (
            <div key={idx} className="flex gap-2.5 items-start text-[11px] leading-relaxed">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
              <div className="flex-1 text-slate-600">
                <span>{activity.text}</span>
                <span className="text-[9px] text-slate-400 ml-1.5 whitespace-nowrap">{activity.time}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </aside>
  );
};

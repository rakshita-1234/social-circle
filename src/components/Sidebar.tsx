import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Rss, MessageSquare, User as UserIcon, Sparkles, Heart, Bell, Compass, Users, Settings as SettingsIcon, Search, Film, Phone, Calendar, Store, Crown, BarChart2, Radio } from 'lucide-react';

interface SidebarProps {
  activeView: string;
  onNavigate: (view: any, targetId?: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeView, onNavigate }) => {
  const { user } = useAuth();
  const asideRef = useRef<HTMLElement>(null);

  // Prevent wheel scrolling at top/bottom bounds of the sidebar from scrolling the main page
  useEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const atTop = el.scrollTop <= 0 && e.deltaY < 0;
      const atBottom = Math.ceil(el.scrollTop + el.clientHeight) >= el.scrollHeight && e.deltaY > 0;
      if (atTop || atBottom) {
        e.preventDefault();
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [user?.id]);

  if (!user) return null;

  const menuItems = [
    { id: 'feed', label: 'Home', icon: Rss },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'recommendations', label: 'AI Discovery', icon: Sparkles },
    { id: 'business', label: 'Professional Hub', icon: BarChart2 },
    { id: 'live', label: 'Live Studio', icon: Radio },
    { id: 'reels', label: 'Reels', icon: Film },
    { id: 'creator', label: 'Creator Hub', icon: Crown },
    { id: 'chat', label: 'Messages', icon: MessageSquare },
    { id: 'calls', label: 'Calls', icon: Phone },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'marketplace', label: 'Marketplace', icon: Store },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'saved', label: 'Saved Posts', icon: Heart },
    { id: 'profile', label: 'Profile', icon: UserIcon, targetId: user.id },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ] as const;

  return (
    <aside
      ref={asideRef}
      className="hidden md:flex flex-col gap-6 w-64 shrink-0 sticky top-[88px] self-start h-[calc(100vh-112px)] overflow-y-auto overscroll-contain pr-1 pb-4"
    >
      
      {/* Profile Card Summary */}
      <div className="shrink-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm text-center relative overflow-hidden">
        {/* Subtle decorative cover bg */}
        <div className="absolute top-0 left-0 w-full h-12 bg-gradient-to-r from-emerald-400 to-emerald-600 opacity-20 pointer-events-none" />
        
        <div className="relative mt-2 flex justify-center">
          <img
            src={user.avatarUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-full object-cover border-2 border-white shadow-md cursor-pointer"
            onClick={() => onNavigate('profile', user.id)}
          />
        </div>

        <h3 
          onClick={() => onNavigate('profile', user.id)}
          className="mt-3 text-sm font-bold text-slate-800 hover:text-emerald-600 transition cursor-pointer"
        >
          {user.name}
        </h3>
        <p className="text-[11px] text-slate-400">@{user.username}</p>

        {/* User stats summary */}
        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-slate-50 pt-4">
          <div 
            onClick={() => onNavigate('profile', user.id)}
            className="flex flex-col items-center cursor-pointer group"
          >
            <span className="text-sm font-bold text-slate-800 group-hover:text-emerald-500 transition-colors">
              {user.followers?.length || 0}
            </span>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Followers</span>
          </div>
          <div 
            onClick={() => onNavigate('profile', user.id)}
            className="flex flex-col items-center cursor-pointer group"
          >
            <span className="text-sm font-bold text-slate-800 group-hover:text-emerald-500 transition-colors">
              {user.following?.length || 0}
            </span>
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Following</span>
          </div>
        </div>
      </div>

      {/* Navigation menu */}
      <div className="shrink-0 rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm flex flex-col gap-1">
        <span className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Menu</span>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id, 'targetId' in item ? item.targetId : undefined)}
              className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-50/20'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Platform Decorative Branding Panel */}
      <div className="shrink-0 rounded-2xl border border-slate-100 bg-gradient-to-br from-slate-900 to-slate-950 p-5 shadow-lg text-white relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl" />
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white mb-4">
          <Sparkles className="h-4.5 w-4.5" />
        </div>
        <h4 className="text-xs font-bold font-display tracking-tight text-white mb-1.5">Original Creative Vibe</h4>
        <p className="text-[10px] text-slate-300 leading-normal mb-3.5">
          Step into a social platform handcrafted for true visual self-expression, without filters or algorithmic noise.
        </p>
        <div className="flex items-center gap-1.5 text-[9px] text-emerald-400 font-bold tracking-wider uppercase">
          <Heart className="h-3.5 w-3.5 fill-current text-rose-500" />
          <span>Made with Social Circle</span>
        </div>
      </div>

      {/* Footer credits info */}
      <div className="shrink-0 px-5 text-[10px] text-slate-400 leading-relaxed font-medium">
        <p>© 2026 Social Circle Inc.</p>
        <p className="mt-1 flex items-center gap-1">
          <span>Social Circle</span>
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
          <span>Online</span>
        </p>
      </div>

    </aside>
  );
};

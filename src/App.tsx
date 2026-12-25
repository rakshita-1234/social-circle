import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { Feed } from './components/Feed';
import { ProfileView } from './components/ProfileView';
import { ChatWindow } from './components/ChatWindow';
import { AuthModal } from './components/AuthModal';
import { RightSidebar } from './components/RightSidebar';
import { NotificationsView } from './components/NotificationsView';
import { SettingsView } from './components/SettingsView';
import { SearchView } from './components/SearchView';
import { ExploreView } from './components/ExploreView';
import { ReelsView } from './components/ReelsView';
import { CallHistoryView } from './components/CallHistoryView';
import { GroupsView } from './components/GroupsView';
import { EventsView } from './components/EventsView';
import { MarketplaceView } from './components/MarketplaceView';
import { CreatorHubView } from './components/CreatorHubView';
import { AIRecommendationsView } from './components/AIRecommendationsView';
import { BusinessDashboardView } from './components/BusinessDashboardView';
import { LiveStreamingView } from './components/LiveStreamingView';
import { CallProvider } from './context/CallContext';
import { CallOverlay } from './components/CallOverlay';
import { Rss, MessageSquare, User as UserIcon, Sparkles, Film, Users, Calendar, Store, Crown, Menu, X, Compass, Search, BarChart2, Radio, Phone, Bell, Heart, Settings as SettingsIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type AppView = 'feed' | 'explore' | 'chat' | 'saved' | 'profile' | 'settings' | 'notifications' | 'search' | 'reels' | 'calls' | 'groups' | 'events' | 'marketplace' | 'creator' | 'recommendations' | 'business' | 'live';

const VALID_VIEWS: AppView[] = ['feed', 'explore', 'chat', 'saved', 'profile', 'settings', 'notifications', 'search', 'reels', 'calls', 'groups', 'events', 'marketplace', 'creator', 'recommendations', 'business', 'live'];

const parseHashRoute = (): { view: AppView; targetId: string } => {
  if (typeof window === 'undefined') return { view: 'feed', targetId: '' };
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { view: 'feed', targetId: '' };
  const [viewPart, ...rest] = raw.split('/');
  const decodedTarget = decodeURIComponent(rest.join('/'));
  if (VALID_VIEWS.includes(viewPart as AppView)) {
    return { view: viewPart as AppView, targetId: decodedTarget };
  }
  return { view: 'feed', targetId: '' };
};

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const initialRoute = parseHashRoute();
  const [view, setView] = useState<AppView>(initialRoute.view);
  const [profileUserId, setProfileUserId] = useState<string>(initialRoute.view === 'profile' ? initialRoute.targetId : '');
  const [chatUserId, setChatUserId] = useState<string>(initialRoute.view === 'chat' ? initialRoute.targetId : '');
  const [searchQueryPrefill, setSearchQueryPrefill] = useState<string>(initialRoute.view === 'search' ? initialRoute.targetId : '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Apply persisted user theme ('light' | 'dark' | 'slate')
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-slate');
    const selectedTheme = user?.theme || 'light';
    if (selectedTheme === 'dark') {
      root.classList.add('dark');
    } else if (selectedTheme === 'slate') {
      root.classList.add('theme-slate');
    }
  }, [user?.theme]);

  // Reset navigation state when user logs out (wait until auth hydration completes)
  useEffect(() => {
    if (loading) return;
    if (!user) {
      setView('feed');
      setProfileUserId('');
      setChatUserId('');
      setSearchQueryPrefill('');
      setMobileMenuOpen(false);
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  }, [user?.id, loading]);

  // Keep URL hash synced with active view so browser refresh stays on the current page
  useEffect(() => {
    if (!user) return;
    let nextHash = `#${view}`;
    if (view === 'profile' && profileUserId) nextHash += `/${encodeURIComponent(profileUserId)}`;
    else if (view === 'chat' && chatUserId) nextHash += `/${encodeURIComponent(chatUserId)}`;
    else if (view === 'search' && searchQueryPrefill) nextHash += `/${encodeURIComponent(searchQueryPrefill)}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [user, view, profileUserId, chatUserId, searchQueryPrefill]);

  const handleNavigate = (targetView: AppView, targetId?: string) => {
    setView(targetView);
    setMobileMenuOpen(false);
    if (targetView === 'profile' && targetId) {
      setProfileUserId(targetId);
    } else if (targetView === 'profile' && user) {
      setProfileUserId(user.id);
    }

    if (targetView === 'chat') {
      setChatUserId(targetId || '');
    } else {
      setChatUserId('');
    }

    if (targetView === 'search') {
      setSearchQueryPrefill(targetId || '');
    } else {
      setSearchQueryPrefill('');
    }

    // Scroll smoothly back to top on transitions
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-50 gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/20 animate-bounce">
          <Sparkles className="h-6 w-6 animate-pulse" />
        </div>
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest animate-pulse">
          Loading Social Circle...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pb-20 md:pb-0">
      
      {/* Dynamic Header */}
      <Navbar onNavigate={handleNavigate} activeView={view} />

      {!user ? (
        <AuthModal />
      ) : (
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 flex gap-6">
          
          {/* Left Panel: Desktop bento side rail */}
          <Sidebar activeView={view} onNavigate={handleNavigate} />

          {/* Dynamic Content Frame with Smooth Transition Animation */}
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={view + (view === 'profile' ? profileUserId : '')}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                {view === 'feed' && <Feed mode="feed" onNavigateToProfile={(uid) => handleNavigate('profile', uid)} />}
                {view === 'explore' && (
                  <ExploreView 
                    onNavigateToProfile={(uid) => handleNavigate('profile', uid)} 
                    onSearchHashtag={(tag) => handleNavigate('search', `#${tag}`)}
                  />
                )}
                {view === 'search' && (
                  <SearchView 
                    onNavigateToProfile={(uid) => handleNavigate('profile', uid)} 
                    initialQuery={searchQueryPrefill}
                  />
                )}
                {view === 'saved' && <Feed mode="saved" onNavigateToProfile={(uid) => handleNavigate('profile', uid)} />}
                {view === 'notifications' && <NotificationsView onNavigateToProfile={(uid) => handleNavigate('profile', uid)} />}
                {view === 'settings' && <SettingsView />}
                {view === 'reels' && <ReelsView />}
                {view === 'groups' && <GroupsView />}
                {view === 'events' && <EventsView />}
                {view === 'marketplace' && <MarketplaceView />}
                {view === 'creator' && <CreatorHubView />}
                {view === 'recommendations' && (
                  <AIRecommendationsView
                    onNavigateToProfile={(uid) => handleNavigate('profile', uid)}
                    onNavigateToView={(v, targetId) => handleNavigate(v, targetId)}
                  />
                )}
                {view === 'business' && <BusinessDashboardView />}
                {view === 'live' && <LiveStreamingView />}
                {view === 'calls' && (
                  <CallHistoryView 
                    onNavigateToProfile={(uid) => handleNavigate('profile', uid)} 
                  />
                )}
                {view === 'profile' && (
                  <ProfileView 
                    userId={profileUserId || user.id} 
                    onNavigateToChat={(uid) => handleNavigate('chat', uid)}
                    onNavigateToProfile={(uid) => handleNavigate('profile', uid)}
                  />
                )}
                {view === 'chat' && <ChatWindow initialUserId={chatUserId} />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Panel: Desktop Suggested/Trending sidebar */}
          {(view === 'feed' || view === 'explore' || view === 'saved' || view === 'search') && (
            <RightSidebar
              onNavigateToProfile={(uid) => handleNavigate('profile', uid)}
              onSelectHashtag={(tag) => handleNavigate('search', tag)}
            />
          )}

        </main>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      {user && (
        <nav className="md:hidden fixed bottom-0 left-0 w-full border-t border-slate-100 bg-white/95 backdrop-blur-md min-h-16 px-2 pb-[env(safe-area-inset-bottom)] flex items-center justify-around z-40 shadow-lg">
          <button
            onClick={() => handleNavigate('feed')}
            className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors px-2 py-1 ${
              view === 'feed' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Rss className="h-5 w-5" />
            <span className="text-[10px] font-bold">Feed</span>
          </button>

          <button
            onClick={() => handleNavigate('explore')}
            className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors px-2 py-1 ${
              view === 'explore' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span className="text-[10px] font-bold">Explore</span>
          </button>

          <button
            onClick={() => handleNavigate('chat')}
            className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors px-2 py-1 relative ${
              view === 'chat' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-[10px] font-bold">Chats</span>
          </button>

          <button
            onClick={() => handleNavigate('profile', user.id)}
            className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors px-2 py-1 ${
              view === 'profile' && profileUserId === user.id ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <UserIcon className="h-5 w-5" />
            <span className="text-[10px] font-bold">Profile</span>
          </button>

          <button
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            className={`flex flex-col items-center gap-0.5 cursor-pointer transition-colors px-2 py-1 ${
              mobileMenuOpen ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Menu className="h-5 w-5" />
            <span className="text-[10px] font-bold">More</span>
          </button>
        </nav>
      )}

      {/* MOBILE FULL MENU DRAWER (exposes all 17 views on mobile) */}
      <AnimatePresence>
        {user && mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm"
          >
            <motion.div
              onClick={(e) => e.stopPropagation()}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-72 max-w-[85vw] h-full bg-white shadow-2xl p-4 pb-8 flex flex-col overflow-y-auto overscroll-contain"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2 shrink-0">
                <span className="text-sm font-bold text-slate-800">All Sections</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-col gap-0.5">
                {([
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
                ] as const).map((item) => {
                  const Icon = item.icon;
                  const isActive = view === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavigate(item.id, 'targetId' in item ? item.targetId : undefined)}
                      className={`w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-600' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <CallProvider>
          <AppContent />
          <CallOverlay />
        </CallProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

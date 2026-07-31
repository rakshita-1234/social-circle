import React, { useState } from 'react';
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
import { Rss, MessageSquare, User as UserIcon, Sparkles, Film, Phone, Users, Calendar, Store, Crown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type AppView = 'feed' | 'explore' | 'chat' | 'saved' | 'profile' | 'settings' | 'notifications' | 'search' | 'reels' | 'calls' | 'groups' | 'events' | 'marketplace' | 'creator' | 'recommendations' | 'business' | 'live';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [view, setView] = useState<AppView>('feed');
  const [profileUserId, setProfileUserId] = useState<string>('');
  const [searchQueryPrefill, setSearchQueryPrefill] = useState<string>('');

  const handleNavigate = (targetView: AppView, targetId?: string) => {
    setView(targetView);
    if (targetView === 'profile' && targetId) {
      setProfileUserId(targetId);
    } else if (targetView === 'profile' && user) {
      setProfileUserId(user.id);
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
                    onNavigateToView={(v) => handleNavigate(v)}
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
                {view === 'chat' && <ChatWindow />}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right Panel: Desktop Suggested/Trending sidebar */}
          {(view === 'feed' || view === 'explore' || view === 'saved' || view === 'search') && (
            <RightSidebar onNavigateToProfile={(uid) => handleNavigate('profile', uid)} />
          )}

        </main>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      {user && (
        <nav className="md:hidden fixed bottom-0 left-0 w-full border-t border-slate-100 bg-white/95 backdrop-blur-md h-16 px-6 flex items-center justify-around z-40 shadow-lg">
          <button
            onClick={() => handleNavigate('feed')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              view === 'feed' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Rss className="h-5 w-5" />
            <span className="text-[10px] font-bold">Feed</span>
          </button>

          <button
            onClick={() => handleNavigate('groups')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              view === 'groups' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Users className="h-5 w-5" />
            <span className="text-[10px] font-bold">Groups</span>
          </button>

          <button
            onClick={() => handleNavigate('events')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              view === 'events' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Calendar className="h-5 w-5" />
            <span className="text-[10px] font-bold">Events</span>
          </button>

          <button
            onClick={() => handleNavigate('marketplace')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              view === 'marketplace' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Store className="h-5 w-5" />
            <span className="text-[10px] font-bold">Market</span>
          </button>

          <button
            onClick={() => handleNavigate('creator')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              view === 'creator' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Crown className="h-5 w-5" />
            <span className="text-[10px] font-bold">Creator</span>
          </button>

          <button
            onClick={() => handleNavigate('chat')}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors relative ${
              view === 'chat' ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <MessageSquare className="h-5 w-5" />
            <span className="text-[10px] font-bold">Chats</span>
          </button>

          <button
            onClick={() => handleNavigate('profile', user.id)}
            className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${
              view === 'profile' && profileUserId === user.id ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <UserIcon className="h-5 w-5" />
            <span className="text-[10px] font-bold">Profile</span>
          </button>
        </nav>
      )}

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

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell, PieChart, Pie
} from 'recharts';
import {
  Award, BarChart2, Briefcase, Calendar, Check, CheckCircle2, Clock, Crown,
  Eye, Heart, HelpCircle, Image as ImageIcon, Link as LinkIcon, MessageSquare,
  Lock, Users, Plus, RefreshCw, Send, ShieldCheck, Sparkles, Star, Tag, Trash2,
  Volume2, X, AlertTriangle, Globe, Phone, MapPin, EyeOff, ShieldAlert, FolderHeart, Save
} from 'lucide-react';

type SubTab = 'account' | 'analytics' | 'ads' | 'verification' | 'privacy' | 'collections';

export const BusinessDashboardView: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<SubTab>('account');

  // Loading states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Business Profile Form
  const [businessProfile, setBusinessProfile] = useState({
    businessName: '',
    category: 'Technology',
    contactEmail: '',
    contactPhone: '',
    website: '',
    address: '',
    hours: '9:00 AM - 6:00 PM'
  });

  // Campaigns & Ads Form
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    budget: 150,
    duration: 7,
    targetAudience: '18-35 Tech Enthusiasts',
    adType: 'post',
    title: '',
    content: '',
    imageUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80',
    videoUrl: ''
  });

  const [campaigns, setCampaigns] = useState<any[]>([]);

  // Verification Request Form
  const [verificationForm, setVerificationForm] = useState({
    fullName: '',
    category: 'News & Media',
    documentType: 'Passport',
    documentUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80'
  });
  const [verificationStatus, setVerificationStatus] = useState<any>(null);
  const [allVerificationRequests, setAllVerificationRequests] = useState<any[]>([]);

  // Advanced Privacy Form
  const [privacySettings, setPrivacySettings] = useState({
    isPrivate: false,
    hideLastSeen: false,
    hideOnlineStatus: false,
    hideReadReceipts: false,
    closeFriendsText: '',
    hideStoryFromText: '',
    blockedUsersText: '',
    mutedUsersText: '',
    restrictedUsersText: ''
  });

  // Bookmark Collections State
  const [collections, setCollections] = useState<any[]>([]);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [selectedCollection, setSelectedCollection] = useState<any>(null);
  const [savedPosts, setSavedPosts] = useState<any[]>([]);

  // Analytics State
  const [analytics, setAnalytics] = useState<any>(null);

  // Message logs
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const triggerMessage = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  // FETCH EVERYTHING
  const fetchData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Business Profile
      const bpRes = await axios.get('/api/business/profile');
      if (bpRes.data?.profile) {
        setBusinessProfile({
          businessName: bpRes.data.profile.businessName || '',
          category: bpRes.data.profile.category || 'Technology',
          contactEmail: bpRes.data.profile.contactEmail || user.email,
          contactPhone: bpRes.data.profile.contactPhone || '',
          website: bpRes.data.profile.website || '',
          address: bpRes.data.profile.address || '',
          hours: bpRes.data.profile.hours || '9:00 AM - 6:00 PM'
        });
      }

      // 2. Campaigns
      const campRes = await axios.get('/api/ads/campaigns');
      setCampaigns(campRes.data?.campaigns || []);

      // 3. Verification Status
      const verRes = await axios.get('/api/verification/status');
      setVerificationStatus(verRes.data?.request);

      // 4. Admin Verification Requests (all)
      const verAllRes = await axios.get('/api/verification/admin/requests');
      setAllVerificationRequests(verAllRes.data?.requests || []);

      // 5. Analytics
      const analRes = await axios.get('/api/analytics');
      setAnalytics(analRes.data?.analytics);

      // 6. Collections
      const collRes = await axios.get('/api/collections');
      const collList = collRes.data?.collections || [];
      setCollections(collList);
      setSelectedCollection((prev: any) =>
        prev ? collList.find((c: any) => c.id === prev.id) || null : null
      );

      // Load Saved Posts directly for the collection display context
      const savedRes = await axios.get('/api/posts/saved');
      setSavedPosts(savedRes.data?.posts || []);

      // Privacy Settings from User Doc
      setPrivacySettings({
        isPrivate: !!user.isPrivate,
        hideLastSeen: !!user.hideLastSeen,
        hideOnlineStatus: !!user.hideOnlineStatus,
        hideReadReceipts: !!user.hideReadReceipts,
        closeFriendsText: (user.closeFriends || []).join(', '),
        hideStoryFromText: (user.hideStoryFrom || []).join(', '),
        blockedUsersText: (user.blockedUsers || []).join(', '),
        mutedUsersText: (user.mutedUsers || []).join(', '),
        restrictedUsersText: (user.restrictedUsers || []).join(', ')
      });

    } catch (err) {
      console.error('Failed to load professional data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.id, activeTab]);

  // BUSINESS ACTIONS
  const handleSwitchAccount = async (type: 'personal' | 'creator' | 'business') => {
    setSaving(true);
    try {
      const res = await axios.post('/api/business/switch', { accountType: type });
      triggerMessage(res.data.message);
      await refreshUser();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Switch failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateBusinessProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await axios.patch('/api/business/profile', businessProfile);
      triggerMessage(res.data.message);
      await refreshUser();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  // AD CAMPAIGN ACTIONS
  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/api/ads/campaigns', campaignForm);
      triggerMessage('Campaign and Sponsor Ad created successfully.');
      // reset form
      setCampaignForm({
        name: '',
        budget: 150,
        duration: 7,
        targetAudience: '18-35 Tech Enthusiasts',
        adType: 'post',
        title: '',
        content: '',
        imageUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80',
        videoUrl: ''
      });
      fetchData();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Ad creation failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  // VERIFICATION ACTIONS
  const handleRequestVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/api/verification/request', verificationForm);
      triggerMessage('Verification request submitted successfully.');
      fetchData();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Request failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAdminVerify = async (requestId: string, status: 'approved' | 'rejected' | 'remove', userId?: string) => {
    try {
      const res = await axios.post('/api/verification/admin/update', { requestId, status, userId });
      triggerMessage(`Updated status to: ${status}`);
      await refreshUser();
      fetchData();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Admin action failed', 'error');
    }
  };

  // PRIVACY SETTINGS ACTIONS
  const handleUpdatePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        isPrivate: privacySettings.isPrivate,
        hideLastSeen: privacySettings.hideLastSeen,
        hideOnlineStatus: privacySettings.hideOnlineStatus,
        hideReadReceipts: privacySettings.hideReadReceipts,
        closeFriends: privacySettings.closeFriendsText.split(',').map(s => s.trim()).filter(Boolean),
        hideStoryFrom: privacySettings.hideStoryFromText.split(',').map(s => s.trim()).filter(Boolean),
        blockedUsers: privacySettings.blockedUsersText.split(',').map(s => s.trim()).filter(Boolean),
        mutedUsers: privacySettings.mutedUsersText.split(',').map(s => s.trim()).filter(Boolean),
        restrictedUsers: privacySettings.restrictedUsersText.split(',').map(s => s.trim()).filter(Boolean)
      };

      await axios.patch('/api/privacy/settings', payload);
      triggerMessage('Privacy settings persisted successfully.');
      await refreshUser();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Privacy update failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  // BOOKMARK COLLECTIONS ACTIONS
  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    try {
      await axios.post('/api/collections', { name: newCollectionName });
      triggerMessage('Collection created.');
      setNewCollectionName('');
      fetchData();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Failed to create collection', 'error');
    }
  };

  const handleDeleteCollection = async (id: string) => {
    try {
      await axios.delete(`/api/collections/${id}`);
      triggerMessage('Collection deleted.');
      if (selectedCollection?.id === id) setSelectedCollection(null);
      fetchData();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Deletion failed', 'error');
    }
  };

  const handleSaveToCollection = async (collectionId: string, itemId: string, itemType: 'post' | 'reel') => {
    try {
      await axios.post('/api/collections/save', { collectionId, itemId, itemType });
      triggerMessage('Bookmark collection organized.');
      fetchData();
    } catch (err: any) {
      triggerMessage(err.response?.data?.error || 'Failed to toggle bookmark', 'error');
    }
  };

  return (
    <div id="pro-hub-root" className="w-full space-y-6 pb-20">
      {/* Dynamic Notifications Banner */}
      <AnimatePresence>
        {message && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-5 right-5 z-50 px-5 py-3.5 rounded-2xl shadow-xl border text-xs font-bold flex items-center gap-2.5 ${
              message.type === 'success'
                ? 'bg-emerald-500 text-white border-emerald-400'
                : 'bg-rose-500 text-white border-rose-400'
            }`}
          >
            {message.type === 'success' ? <CheckCircle2 className="h-4.5 w-4.5" /> : <AlertTriangle className="h-4.5 w-4.5" />}
            <span>{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Glassmorphic Header */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2.5 py-1 rounded-full">
                Professional Workspace
              </span>
              {user?.isVerified && (
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-widest bg-amber-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                  <Crown className="h-3 w-3 fill-amber-500 text-amber-500" />
                  Verified Partner
                </span>
              )}
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight mt-3">
              Professional & Privacy Control Panel
            </h1>
            <p className="text-xs text-slate-400 mt-1 max-w-xl">
              Switch roles, launch ad targeting campaigns, track engagement charts, organize bookmarks, verify accounts, and manage granular privacy.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-400">Current Role:</span>
            <span className="px-3.5 py-2 bg-slate-900 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-md flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
              {user?.accountType || 'personal'}
            </span>
          </div>
        </div>

        {/* Workspace Menu Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-50 mt-6 pt-5">
          {(
            [
              { id: 'account', label: 'Role & Profile', icon: Briefcase },
              { id: 'analytics', label: 'Analytics Insights', icon: BarChart2 },
              { id: 'ads', label: 'Sponsor Ads', icon: Tag },
              { id: 'verification', label: 'Verification Center', icon: ShieldCheck },
              { id: 'privacy', label: 'Advanced Privacy', icon: Lock },
              { id: 'collections', label: 'Bookmark Collections', icon: FolderHeart }
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/10'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-800 border border-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* RENDER ACTIVE TAB BODY */}
      <div className="space-y-6">
        {loading ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4">
            <RefreshCw className="h-8 w-8 text-emerald-500 animate-spin" />
            <p className="text-xs font-medium text-slate-400">Loading Workspace Assets...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">

            {/* TAB 1: ROLE & SWITCHER */}
            {activeTab === 'account' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Account role switcher */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm lg:col-span-1 space-y-5">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3">
                    Switch Account Role
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Instantly migrate your profile tier. Businesses get access to campaign management. Creators unlock monetization pipelines.
                  </p>

                  <div className="space-y-2.5 pt-2">
                    {[
                      { type: 'personal', desc: 'Standard visual circle feeds', color: 'border-slate-100 hover:border-slate-300' },
                      { type: 'creator', desc: 'Monetize and live stream feeds', color: 'border-amber-200 bg-amber-500/5 hover:border-amber-400' },
                      { type: 'business', desc: 'Launch targeted ads and view insights', color: 'border-emerald-200 bg-emerald-500/5 hover:border-emerald-400' }
                    ].map((role) => (
                      <button
                        key={role.type}
                        onClick={() => handleSwitchAccount(role.type as any)}
                        disabled={saving}
                        className={`w-full text-left p-4 rounded-2xl border transition duration-200 flex flex-col gap-1 cursor-pointer relative group ${
                          user?.accountType === role.type ? 'ring-2 ring-emerald-500 border-transparent' : role.color
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">{role.type}</span>
                          {user?.accountType === role.type && (
                            <span className="h-4.5 w-4.5 rounded-full bg-emerald-500 flex items-center justify-center text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 leading-tight">{role.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Business Profile Metadata Form */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm lg:col-span-2">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3 mb-5">
                    Configure Business Details
                  </h3>

                  {user?.accountType !== 'business' ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center space-y-3">
                      <Briefcase className="h-10 w-10 text-slate-400" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-700">Business Profile Disabled</h4>
                        <p className="text-[10px] text-slate-400 max-w-xs mt-0.5">
                          Please switch your account type to <strong>Business</strong> on the left to activate website, contact links, address cards, and office hours.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleUpdateBusinessProfile} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Business Name</label>
                          <input
                            type="text"
                            value={businessProfile.businessName}
                            onChange={e => setBusinessProfile({ ...businessProfile, businessName: e.target.value })}
                            placeholder="Circle Labs Inc."
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Category</label>
                          <select
                            value={businessProfile.category}
                            onChange={e => setBusinessProfile({ ...businessProfile, category: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          >
                            <option value="Technology">Technology</option>
                            <option value="Creator Studio">Creator Studio</option>
                            <option value="Local Store">Local Store</option>
                            <option value="News & Publisher">News & Publisher</option>
                            <option value="Fitness & Health">Fitness & Health</option>
                          </select>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact Email</label>
                          <input
                            type="email"
                            value={businessProfile.contactEmail}
                            onChange={e => setBusinessProfile({ ...businessProfile, contactEmail: e.target.value })}
                            placeholder="partners@labs.com"
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                            required
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact Phone</label>
                          <input
                            type="text"
                            value={businessProfile.contactPhone}
                            onChange={e => setBusinessProfile({ ...businessProfile, contactPhone: e.target.value })}
                            placeholder="+1 (555) 432-1000"
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Website URL</label>
                          <input
                            type="url"
                            value={businessProfile.website}
                            onChange={e => setBusinessProfile({ ...businessProfile, website: e.target.value })}
                            placeholder="https://labs.com"
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Hours</label>
                          <input
                            type="text"
                            value={businessProfile.hours}
                            onChange={e => setBusinessProfile({ ...businessProfile, hours: e.target.value })}
                            placeholder="Mon - Fri, 9:00 AM - 6:00 PM"
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Business Address</label>
                        <input
                          type="text"
                          value={businessProfile.address}
                          onChange={e => setBusinessProfile({ ...businessProfile, address: e.target.value })}
                          placeholder="Silicon Valley Blvd, Block C, California, CA"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                        />
                      </div>

                      <div className="pt-3 border-t border-slate-50 flex justify-end">
                        <button
                          type="submit"
                          disabled={saving}
                          className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-lg cursor-pointer flex items-center gap-1"
                        >
                          <Save className="h-4 w-4" />
                          <span>Save Business Profile</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: METRICS & GRAPHS */}
            {activeTab === 'analytics' && analytics && (
              <div className="space-y-6">
                {/* Micro KPIs row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Profile Visits', count: analytics.profileVisits, color: 'text-emerald-600 bg-emerald-50' },
                    { label: 'Post Reach', count: analytics.postReach, color: 'text-sky-600 bg-sky-50' },
                    { label: 'Story Reach', count: analytics.storyReach, color: 'text-purple-600 bg-purple-50' },
                    { label: 'Reel Impressions', count: analytics.reelReach, color: 'text-pink-600 bg-pink-50' }
                  ].map((kpi, idx) => (
                    <div key={idx} className="bg-white border border-slate-100 p-4.5 rounded-2xl shadow-sm flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{kpi.label}</span>
                        <span className="text-xl font-black text-slate-800 mt-1">{kpi.count.toLocaleString()}</span>
                      </div>
                      <span className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${kpi.color}`}>
                        +14%
                      </span>
                    </div>
                  ))}
                </div>

                {/* Chart container */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Line Area Chart */}
                  <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm lg:col-span-2">
                    <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-5 flex items-center gap-1.5">
                      <BarChart2 className="h-4 w-4 text-emerald-500" />
                      Followers Growth Over Time
                    </h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics.followersGrowth || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorF" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} tickLine={false} />
                          <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                          <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #f1f5f9', fontSize: '11px' }} />
                          <Area type="monotone" dataKey="count" name="Followers" stroke="#10b981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorF)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Demographic Age PIE Chart */}
                  <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm">
                    <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider mb-5 flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-sky-500" />
                      Audience Demographic Age Groups
                    </h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.audienceInsights || []} layout="vertical" margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                          <XAxis type="number" stroke="#94a3b8" fontSize={9} />
                          <YAxis dataKey="ageGroup" type="category" stroke="#94a3b8" fontSize={10} tickLine={false} />
                          <Tooltip />
                          <Bar dataKey="percentage" name="Percentage %" fill="#0ea5e9" radius={[0, 4, 4, 0]}>
                            {(analytics.audienceInsights || []).map((entry: any, index: number) => {
                              const colors = ['#10b981', '#0ea5e9', '#8b5cf6', '#ec4899', '#f59e0b'];
                              return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                            })}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Additional platform interactions metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="text-xs font-extrabold text-slate-800">Direct Message Interactions</h4>
                      <p className="text-[10px] text-slate-400">Total conversation threads in current cycle</p>
                    </div>
                    <span className="text-2xl font-black text-slate-800">{analytics.messageCount || 34}</span>
                  </div>

                  <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-sm flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="text-xs font-extrabold text-slate-800">Real-time Call Statistics</h4>
                      <p className="text-[10px] text-slate-400">Total video and audio room slots hosted</p>
                    </div>
                    <span className="text-2xl font-black text-slate-800">{analytics.callCount || 8}</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SPONSOR ADS & BUDGETS */}
            {activeTab === 'ads' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Create Campaign form */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm lg:col-span-1 space-y-4">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3">
                    Launch Ad Campaign
                  </h3>

                  <form onSubmit={handleCreateCampaign} className="space-y-4 pt-1">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Campaign Title</label>
                      <input
                        type="text"
                        value={campaignForm.name}
                        onChange={e => setCampaignForm({ ...campaignForm, name: e.target.value })}
                        placeholder="Summer Tech Sale"
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Budget ($ USD)</label>
                        <input
                          type="number"
                          value={campaignForm.budget}
                          onChange={e => setCampaignForm({ ...campaignForm, budget: Number(e.target.value) })}
                          placeholder="150"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Duration (Days)</label>
                        <input
                          type="number"
                          value={campaignForm.duration}
                          onChange={e => setCampaignForm({ ...campaignForm, duration: Number(e.target.value) })}
                          placeholder="7"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Target Audience</label>
                      <input
                        type="text"
                        value={campaignForm.targetAudience}
                        onChange={e => setCampaignForm({ ...campaignForm, targetAudience: e.target.value })}
                        placeholder="Developers aged 20-35"
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase">Creative Ad Type</label>
                      <select
                        value={campaignForm.adType}
                        onChange={e => setCampaignForm({ ...campaignForm, adType: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                      >
                        <option value="post">Sponsored Post (Feed)</option>
                        <option value="story">Sponsored Story (Banner)</option>
                        <option value="reel">Sponsored Reel (Short-form)</option>
                      </select>
                    </div>

                    <div className="border-t border-slate-50 pt-3 space-y-3">
                      <span className="text-[10px] font-extrabold text-slate-600 block uppercase tracking-wide">Creative Assets</span>
                      
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Ad Headline</label>
                        <input
                          type="text"
                          value={campaignForm.title}
                          onChange={e => setCampaignForm({ ...campaignForm, title: e.target.value })}
                          placeholder="Learn React Faster than Ever"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Body Content</label>
                        <textarea
                          value={campaignForm.content}
                          onChange={e => setCampaignForm({ ...campaignForm, content: e.target.value })}
                          placeholder="Take your dev career to the absolute next tier today. Join for free!"
                          rows={2}
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500 resize-none"
                          required
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Banner Image Link</label>
                        <input
                          type="text"
                          value={campaignForm.imageUrl}
                          onChange={e => setCampaignForm({ ...campaignForm, imageUrl: e.target.value })}
                          placeholder="Unsplash / custom image link"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1 mt-2"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Launch Campaign</span>
                    </button>
                  </form>
                </div>

                {/* Campaign tracker lists */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm lg:col-span-2 space-y-4">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3">
                    Active Ad Campaigns
                  </h3>

                  {campaigns.length === 0 ? (
                    <div className="py-12 text-center bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center justify-center space-y-3">
                      <Tag className="h-10 w-10 text-slate-300" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-600">No active promotions</h4>
                        <p className="text-[10px] text-slate-400 max-w-xs mt-0.5">
                          Configure a budget, headline copy, and audience segment on the left to push sponsored items directly onto client feeds.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4.5">
                      {campaigns.map((camp) => (
                        <div
                          key={camp.id}
                          className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4.5 flex flex-col sm:flex-row justify-between gap-4"
                        >
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-800">{camp.name}</span>
                              <span className="text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                Active
                              </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 border-t border-b border-slate-100 py-2.5 my-2 text-center">
                              <div>
                                <span className="text-[9px] text-slate-400 block font-semibold uppercase">Budget</span>
                                <span className="text-xs font-extrabold text-slate-700">${camp.budget}</span>
                              </div>
                              <div>
                                <span className="text-[9px] text-slate-400 block font-semibold uppercase">Spent</span>
                                <span className="text-xs font-extrabold text-emerald-600">${camp.spent}</span>
                              </div>
                              <div>
                                <span className="text-[9px] text-slate-400 block font-semibold uppercase">Type</span>
                                <span className="text-xs font-extrabold text-slate-700 capitalize">{camp.ads?.[0]?.adType || 'post'}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 text-[10px] text-slate-400">
                              <span>Views: <strong className="text-slate-700">{camp.views || 0}</strong></span>
                              <span>Clicks: <strong className="text-slate-700">{camp.clicks || 0}</strong></span>
                              <span>Target: <strong className="text-slate-700 truncate">{camp.targetAudience}</strong></span>
                            </div>
                          </div>

                          {camp.ads?.[0] && (
                            <div className="w-32 h-24 rounded-xl overflow-hidden bg-slate-100 border border-slate-100 shrink-0 self-center">
                              <img
                                src={camp.ads[0].imageUrl || 'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=200&q=80'}
                                alt="ad"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: VERIFICATION PORTAL & APPROVAL PANEL */}
            {activeTab === 'verification' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* User Verification Request Space */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm space-y-4">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3">
                    Submit Verification Request
                  </h3>

                  {user?.isVerified ? (
                    <div className="p-8 text-center bg-amber-50/50 border border-amber-200 rounded-2xl flex flex-col items-center justify-center space-y-3.5">
                      <ShieldCheck className="h-12 w-12 text-amber-500 fill-amber-500 animate-bounce" />
                      <div>
                        <h4 className="text-sm font-extrabold text-slate-800">You are Verified!</h4>
                        <p className="text-xs text-slate-500 max-w-xs mt-1">
                          A beautiful golden crown badge is now visible adjacent to your username across standard feeds, chats, and search results. Keep circle terms active!
                        </p>
                      </div>
                    </div>
                  ) : verificationStatus?.status === 'pending' ? (
                    <div className="p-8 text-center bg-sky-50/50 border border-sky-200 rounded-2xl flex flex-col items-center justify-center space-y-3">
                      <RefreshCw className="h-10 w-10 text-sky-500 animate-spin" />
                      <div>
                        <h4 className="text-xs font-bold text-slate-700">Request Pending Approval</h4>
                        <p className="text-[10px] text-slate-400 max-w-xs mt-0.5">
                          Your request for Full Name: <strong>{verificationStatus.fullName}</strong> is being processed by our administrative panel. You can test instant verification in the adjacent console.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleRequestVerification} className="space-y-4">
                      <p className="text-xs text-slate-400">
                        Requesting verification gives you access to a custom badge, high-ranking recommendations scores, and expanded visibility indices.
                      </p>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Legal Full Name</label>
                        <input
                          type="text"
                          value={verificationForm.fullName}
                          onChange={e => setVerificationForm({ ...verificationForm, fullName: e.target.value })}
                          placeholder="Alex Mercer"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Category</label>
                          <select
                            value={verificationForm.category}
                            onChange={e => setVerificationForm({ ...verificationForm, category: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          >
                            <option value="News & Media">News & Media</option>
                            <option value="Entertainment">Entertainment</option>
                            <option value="Government & Politics">Government & Politics</option>
                            <option value="Business & Brand">Business & Brand</option>
                            <option value="Sports">Sports</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-slate-400 uppercase">Document Type</label>
                          <select
                            value={verificationForm.documentType}
                            onChange={e => setVerificationForm({ ...verificationForm, documentType: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          >
                            <option value="Passport">Passport</option>
                            <option value="Driver's License">Driver's License</option>
                            <option value="National ID Card">National ID Card</option>
                            <option value="Articles of Incorporation">Articles of Inc.</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Document Proof Link (URL)</label>
                        <input
                          type="text"
                          value={verificationForm.documentUrl}
                          onChange={e => setVerificationForm({ ...verificationForm, documentUrl: e.target.value })}
                          placeholder="Provide a secure hosted image or PDF link"
                          className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>Submit Verification Proposal</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* ADMIN APPROVAL PANEL (Always visible in testing environment for effortless debugging) */}
                <div className="bg-slate-900 text-slate-100 p-6 rounded-3xl shadow-lg border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Crown className="h-4.5 w-4.5 fill-amber-500 text-amber-500" />
                      Admin Approver Console
                    </h3>
                    <span className="text-[9px] font-bold uppercase px-2 py-0.5 bg-slate-800 text-amber-400 rounded-full">
                      Testing Mode
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Review incoming verification submissions or toggle badge status for testing.
                  </p>

                  <div className="space-y-3 pt-1">
                    {/* Instant Admin toggle self */}
                    <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-extrabold text-white block">Verify Current Account</span>
                        <span className="text-[9px] text-slate-400">Toggle Golden Badge on/off for @{user?.username}</span>
                      </div>
                      <button
                        onClick={() => handleAdminVerify(Math.random().toString(), user?.isVerified ? 'remove' : 'approved', user?.id)}
                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase tracking-wider cursor-pointer transition ${
                          user?.isVerified
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                        }`}
                      >
                        {user?.isVerified ? 'Revoke Status' : 'Grant Badge'}
                      </button>
                    </div>

                    {/* Pending Requests Lists */}
                    <span className="text-[10px] font-extrabold text-slate-400 block uppercase tracking-wider mt-4">Submitted requests ({allVerificationRequests.length})</span>
                    
                    {allVerificationRequests.length === 0 ? (
                      <p className="text-[10px] text-slate-500 italic">No incoming requests submitted in this workspace session.</p>
                    ) : (
                      <div className="space-y-2">
                        {allVerificationRequests.map((req) => (
                          <div
                            key={req.id}
                            className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-850 flex items-center justify-between gap-3"
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-extrabold text-white">@{req.username}</span>
                                <span className="text-[8px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-sky-400">{req.status}</span>
                              </div>
                              <span className="text-[9px] text-slate-400 block truncate">Legal: {req.fullName} • {req.category}</span>
                            </div>

                            {req.status === 'pending' && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => handleAdminVerify(req.id, 'approved')}
                                  className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                                  title="Approve"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => handleAdminVerify(req.id, 'rejected')}
                                  className="p-1 bg-rose-600 hover:bg-rose-700 text-white rounded cursor-pointer"
                                  title="Reject"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: ADVANCED PRIVACY CONTROLS */}
            {activeTab === 'privacy' && (
              <div className="bg-white border border-slate-100 p-6 md:p-8 rounded-3xl shadow-sm">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3 mb-5">
                  Granular Account Privacy Settings
                </h3>

                <form onSubmit={handleUpdatePrivacy} className="space-y-6">
                  {/* Boolean settings toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        key: 'isPrivate',
                        label: 'Private Profile',
                        desc: 'Requires users to submit follow requests to view photos or reels'
                      },
                      {
                        key: 'hideLastSeen',
                        label: 'Hide Last Seen timestamp',
                        desc: 'Suppresses detailed last online times inside the chat interface'
                      },
                      {
                        key: 'hideOnlineStatus',
                        label: 'Hide Active Green Dot indicator',
                        desc: 'Stops broadcasting real-time online state to chat window rows'
                      },
                      {
                        key: 'hideReadReceipts',
                        label: 'Hide Read Receipts (Blue ticks)',
                        desc: 'Saves message open state without triggering receipts for chat recipients'
                      }
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <span className="text-xs font-black text-slate-800 block">{item.label}</span>
                          <p className="text-[10px] text-slate-400 leading-tight">{item.desc}</p>
                        </div>
                        <input
                          type="checkbox"
                          checked={(privacySettings as any)[item.key]}
                          onChange={(e) => setPrivacySettings({ ...privacySettings, [item.key]: e.target.checked })}
                          className="h-4.5 w-4.5 accent-emerald-600 rounded cursor-pointer mt-0.5"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Comma-separated user inputs */}
                  <div className="space-y-4 pt-2 border-t border-slate-50">
                    <span className="text-xs font-extrabold text-slate-700 uppercase block tracking-wider">Granular Member Sub-lists</span>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        { key: 'closeFriendsText', label: 'Close Friends (Comma-separated Usernames)', placeholder: 'alex, sarah, mark' },
                        { key: 'hideStoryFromText', label: 'Hide Stories From Usernames', placeholder: 'intruder, spy' },
                        { key: 'blockedUsersText', label: 'Blocked Accounts List', placeholder: 'spammer_1' },
                        { key: 'mutedUsersText', label: 'Muted Usernames', placeholder: 'noisy_user' },
                        { key: 'restrictedUsersText', label: 'Restricted Accounts', placeholder: 'lurker' }
                      ].map((sublist) => (
                        <div key={sublist.key} className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400 uppercase">{sublist.label}</label>
                          <input
                            type="text"
                            value={(privacySettings as any)[sublist.key]}
                            onChange={e => setPrivacySettings({ ...privacySettings, [sublist.key]: e.target.value })}
                            placeholder={sublist.placeholder}
                            className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-50 flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2.5 bg-slate-900 hover:bg-slate-950 text-white text-xs font-bold rounded-xl shadow-lg cursor-pointer flex items-center gap-1.5"
                    >
                      <Lock className="h-4 w-4" />
                      <span>Save Privacy Credentials</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 6: BOOKMARK COLLECTIONS */}
            {activeTab === 'collections' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Collection Lists & Creator */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm lg:col-span-1 space-y-4">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3">
                    Bookmark Organizer
                  </h3>

                  {/* Create Collection input */}
                  <form onSubmit={handleCreateCollection} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="E.g., Dev Tech, Cooking..."
                      value={newCollectionName}
                      onChange={e => setNewCollectionName(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:bg-white focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Create
                    </button>
                  </form>

                  {/* Collections list item row */}
                  <div className="space-y-2 pt-2">
                    <button
                      onClick={() => setSelectedCollection(null)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-between cursor-pointer ${
                        selectedCollection === null
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      <span>All Saved Items ({savedPosts.length})</span>
                    </button>

                    {collections.map((coll) => (
                      <div
                        key={coll.id}
                        className={`w-full rounded-xl transition flex items-center justify-between p-1.5 ${
                          selectedCollection?.id === coll.id
                            ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                            : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <button
                          onClick={() => setSelectedCollection(coll)}
                          className="flex-1 text-left px-2 py-1 text-xs font-extrabold truncate cursor-pointer"
                        >
                          {coll.name}
                        </button>

                        <button
                          onClick={() => handleDeleteCollection(coll.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                          title="Delete collection"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bookmark Content Grid */}
                <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm lg:col-span-2 space-y-4">
                  <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-3">
                    {selectedCollection ? `Collection: ${selectedCollection.name}` : 'All Bookmarks'}
                  </h3>

                  {/* Sub-filtering saved items based on selected category */}
                  {(() => {
                    const displayedItems = selectedCollection
                      ? savedPosts.filter(p => (selectedCollection.postIds || []).includes(p.id))
                      : savedPosts;

                    if (displayedItems.length === 0) {
                      return (
                        <div className="py-16 text-center bg-slate-50 border border-slate-100 rounded-2xl flex flex-col items-center justify-center space-y-3">
                          <FolderHeart className="h-10 w-10 text-slate-300" />
                          <div>
                            <h4 className="text-xs font-bold text-slate-600">No items bookmarked here</h4>
                            <p className="text-[10px] text-slate-400 max-w-xs mt-0.5">
                              {selectedCollection
                                ? 'Toggle standard bookmark tags inside the Home feed or click below to associate saved items into this named folder.'
                                : 'You can click bookmark stars adjacent to feed items to gather visual notes here.'}
                            </p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {displayedItems.map((post) => (
                          <div
                            key={post.id}
                            className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex flex-col justify-between hover:border-slate-200 transition"
                          >
                            <div className="space-y-2">
                              <span className="text-[9px] font-bold text-slate-400">@{post.username}</span>
                              <p className="text-xs font-medium text-slate-700 line-clamp-3 leading-relaxed">
                                {post.content}
                              </p>
                            </div>

                            {/* Organizer selector dropdown right on the bookmark box */}
                            <div className="border-t border-slate-100 pt-2.5 mt-3 flex items-center justify-between gap-2">
                              <span className="text-[9px] font-bold text-slate-400 uppercase">Associate Folder:</span>
                              <select
                                onChange={(e) => {
                                  const cId = e.target.value;
                                  if (cId) {
                                    handleSaveToCollection(cId, post.id, 'post');
                                    e.target.value = '';
                                  }
                                }}
                                className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-[9px] font-bold text-slate-600 focus:outline-none"
                                defaultValue=""
                              >
                                <option value="" disabled>Choose...</option>
                                {collections.map(c => {
                                  const inside = (c.postIds || []).includes(post.id);
                                  return (
                                    <option key={c.id} value={c.id}>
                                      {inside ? `✓ Remove from ${c.name}` : `+ Add to ${c.name}`}
                                    </option>
                                  );
                                })}
                              </select>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Settings, 
  User, 
  Lock, 
  EyeOff, 
  Bell, 
  Palette, 
  Trash2, 
  Check, 
  Sparkles, 
  Info,
  Globe,
  MapPin,
  ExternalLink
} from 'lucide-react';
import { motion } from 'motion/react';

type SettingsTab = 'profile' | 'password' | 'privacy' | 'notifications' | 'theme' | 'danger';

export const SettingsView: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // Tab 1: Edit Profile
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [website, setWebsite] = useState(user?.website || '');
  const [location, setLocation] = useState(user?.location || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [coverUrl, setCoverUrl] = useState(user?.coverUrl || '');

  // Tab 2: Change Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Tab 3: Privacy
  const [isPrivate, setIsPrivate] = useState(user?.isPrivate || false);

  // Tab 4: Notifications
  const [notificationsEnabled, setNotificationsEnabled] = useState(user?.notificationsEnabled ?? true);

  // Tab 5: Theme
  const [theme, setTheme] = useState(user?.theme || 'light');

  // Sync form fields if user profile updates externally
  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setBio(user.bio || '');
    setWebsite(user.website || '');
    setLocation(user.location || '');
    setAvatarUrl(user.avatarUrl || '');
    setCoverUrl(user.coverUrl || '');
    setIsPrivate(user.isPrivate || false);
    setNotificationsEnabled(user.notificationsEnabled ?? true);
    setTheme(user.theme || 'light');
  }, [user?.id, user?.website, user?.location, user?.name, user?.bio, user?.avatarUrl, user?.coverUrl, user?.isPrivate, user?.notificationsEnabled, user?.theme]);

  // Tab 6: Danger Zone
  const [confirmUsername, setConfirmUsername] = useState('');
  const [deleteConfirmationError, setDeleteConfirmationError] = useState('');

  // Common UI State
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const STOCK_AVATARS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
  ];

  const STOCK_COVERS = [
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80',
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    setMessage(null);

    try {
      await axios.patch('/api/users/profile/update', {
        name,
        bio,
        avatarUrl,
        coverUrl,
        website,
        location
      });
      await refreshUser();
      setMessage({ type: 'success', text: 'Profile branding and creative identity updated successfully!' });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to update profile settings.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmNewPassword) {
      setMessage({ type: 'error', text: 'New password and confirmation password do not match.' });
      return;
    }
    setUpdating(true);
    setMessage(null);

    try {
      await axios.put('/api/users/change-password', {
        currentPassword,
        newPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setMessage({ type: 'success', text: 'Password updated successfully!' });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to change password.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdatePrivacy = async (checked: boolean) => {
    setUpdating(true);
    setMessage(null);
    try {
      const res = await axios.put('/api/users/privacy', { isPrivate: checked });
      setIsPrivate(res.data.user.isPrivate);
      await refreshUser();
      setMessage({ type: 'success', text: `Account is now ${checked ? 'Private' : 'Public'}!` });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to update privacy settings.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateNotifications = async (checked: boolean) => {
    setUpdating(true);
    setMessage(null);
    try {
      const res = await axios.put('/api/users/notifications', { notificationsEnabled: checked });
      setNotificationsEnabled(res.data.user.notificationsEnabled);
      await refreshUser();
      setMessage({ type: 'success', text: checked ? 'All notifications enabled.' : 'Notifications disabled.' });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to update notifications settings.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateTheme = async (selectedTheme: string) => {
    setUpdating(true);
    setMessage(null);
    try {
      const res = await axios.put('/api/users/theme', { theme: selectedTheme });
      setTheme(res.data.user.theme);
      await refreshUser();
      setMessage({ type: 'success', text: `Theme preference saved: ${selectedTheme.toUpperCase()}` });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to update theme settings.' });
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteConfirmationError('');
    if (confirmUsername.toLowerCase() !== user?.username.toLowerCase()) {
      setDeleteConfirmationError('Username does not match. Action aborted.');
      return;
    }

    if (!window.confirm('CRITICAL ACTION: Are you absolutely certain you want to delete your account? This action is permanent and cannot be undone.')) {
      return;
    }

    setUpdating(true);
    try {
      await axios.delete('/api/users/delete-account');
      logout();
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to delete account.' });
    } finally {
      setUpdating(false);
    }
  };

  interface SettingsTabItem {
    id: SettingsTab;
    label: string;
    icon: any;
    danger?: boolean;
  }

  const tabs: SettingsTabItem[] = [
    { id: 'profile', label: 'Edit Profile', icon: User },
    { id: 'password', label: 'Change Password', icon: Lock },
    { id: 'privacy', label: 'Privacy Control', icon: EyeOff },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'theme', label: 'Interface Theme', icon: Palette },
    { id: 'danger', label: 'Danger Zone', icon: Trash2, danger: true },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col md:flex-row gap-6">
      
      {/* Settings Navigation Rails */}
      <aside className="w-full md:w-60 shrink-0 flex flex-col gap-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-50 mb-3">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <Settings className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-slate-800">Preferences</h2>
              <p className="text-[10px] text-slate-400">Manage account circle</p>
            </div>
          </div>

          {/* Desktop Tab Buttons */}
          <div className="hidden md:flex flex-col gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setMessage(null);
                  }}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isActive
                      ? tab.danger
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-700'
                      : tab.danger
                      ? 'text-slate-500 hover:bg-rose-50/30 hover:text-rose-600'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${isActive ? (tab.danger ? 'text-rose-600' : 'text-emerald-600') : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mobile Tab Dropdown Picker */}
          <div className="md:hidden">
            <select
              value={activeTab}
              onChange={(e) => {
                setActiveTab(e.target.value as SettingsTab);
                setMessage(null);
              }}
              className="w-full bg-slate-50 border border-slate-100 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none"
            >
              {tabs.map((tab) => (
                <option key={tab.id} value={tab.id}>
                  {tab.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dynamic Join Date Banner */}
        {user && (
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm flex items-center gap-3">
            <Info className="h-4 w-4 text-emerald-500 shrink-0" />
            <div className="text-[10px] text-slate-400 font-medium">
              Member since:{' '}
              <span className="font-bold text-slate-700">
                {new Date(user.createdAt).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>
        )}
      </aside>

      {/* Settings Form Container */}
      <div className="flex-1 min-w-0">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          
          {/* TAB 1: EDIT PROFILE */}
          {activeTab === 'profile' && (
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Public Branding</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Customize your digital name, credentials, links, and location.</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Display Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                    placeholder="Your profile display name"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Biography</label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full bg-slate-50 rounded-xl p-4 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                    placeholder="Tell the circle about your creative pursuits..."
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                      <Globe className="h-3 w-3" />
                      <span>Website / Link</span>
                    </label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                      placeholder="https://yourportfolio.com"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      <span>Physical Location</span>
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                      placeholder="e.g. San Francisco, CA"
                    />
                  </div>
                </div>

                {/* Avatar Stock Presets */}
                <div className="space-y-2 pt-2">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Avatar Photo preset</label>
                  <div className="flex flex-wrap gap-3 items-center">
                    {STOCK_AVATARS.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setAvatarUrl(src)}
                        className="relative h-11 w-11 rounded-full overflow-hidden border-2 cursor-pointer transition shrink-0"
                        style={{ borderColor: avatarUrl === src ? '#059669' : '#f1f5f9' }}
                      >
                        <img src={src} alt="Preset avatar" className="h-full w-full object-cover" />
                        {avatarUrl === src && (
                          <div className="absolute inset-0 bg-emerald-600/30 flex items-center justify-center text-white">
                            <Check className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </button>
                    ))}
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        className="w-full bg-slate-50 rounded-xl px-3.5 py-2 text-[11px] text-slate-700 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                        placeholder="Custom Avatar Image URL..."
                      />
                    </div>
                  </div>
                </div>

                {/* Cover presets */}
                <div className="space-y-2 pt-2">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Cover Image Banner</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {STOCK_COVERS.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCoverUrl(src)}
                        className="relative h-12 rounded-xl overflow-hidden border-2 cursor-pointer transition"
                        style={{ borderColor: coverUrl === src ? '#059669' : '#f1f5f9' }}
                      >
                        <img src={src} alt="Preset cover" className="h-full w-full object-cover" />
                        {coverUrl === src && (
                          <div className="absolute inset-0 bg-emerald-600/30 flex items-center justify-center text-white">
                            <Check className="h-3.5 w-3.5" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    className="w-full bg-slate-50 rounded-xl px-3.5 py-2 text-[11px] text-slate-700 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition mt-2"
                    placeholder="Custom Cover Image URL..."
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-50">
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/10 transition cursor-pointer disabled:opacity-50"
                >
                  {updating ? 'Saving Brand...' : 'Save Profile Details'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: CHANGE PASSWORD */}
          {activeTab === 'password' && (
            <form onSubmit={handleChangePassword} className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Security Credentials</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Ensure your account is protected with a highly resilient password phrase.</p>
              </div>

              <div className="space-y-4 max-w-md">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                    placeholder="Enter current password"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                    placeholder="At least 6 characters"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="w-full bg-slate-50 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none focus:bg-white border border-transparent focus:border-slate-200 transition"
                    placeholder="Confirm at least 6 characters"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-50">
                <button
                  type="submit"
                  disabled={updating}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/10 transition cursor-pointer disabled:opacity-50"
                >
                  {updating ? 'Updating Password...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: PRIVACY CONTROL */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Privacy Control</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Control who can discover, follow, and view your posts and media reels.</p>
              </div>

              <div className="bg-slate-50/50 rounded-2xl border border-slate-100 p-5 flex items-center justify-between">
                <div className="space-y-1 pr-6">
                  <span className="text-xs font-bold text-slate-800 block">Private Account</span>
                  <span className="text-[11px] text-slate-400 leading-relaxed block">
                    When your account is private, only people you approve can see your posts, stories, followers, following list, or video reels.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isPrivate}
                  aria-label="Private Account"
                  onClick={() => handleUpdatePrivacy(!isPrivate)}
                  disabled={updating}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-200 focus:outline-none cursor-pointer ${
                    isPrivate ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-200 ${
                      isPrivate ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: NOTIFICATION SETTINGS */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Notification Alerts</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Set your preferences for comments, follower notices, and dynamic updates.</p>
              </div>

              <div className="bg-slate-50/50 rounded-2xl border border-slate-100 p-5 flex items-center justify-between">
                <div className="space-y-1 pr-6">
                  <span className="text-xs font-bold text-slate-800 block">Enable Push Notifications</span>
                  <span className="text-[11px] text-slate-400 leading-relaxed block">
                    Toggle to enable/disable real-time alert triggers when people comment, follow, or like your posts and short video reels.
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationsEnabled}
                  aria-label="Enable Push Notifications"
                  onClick={() => handleUpdateNotifications(!notificationsEnabled)}
                  disabled={updating}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors duration-200 focus:outline-none cursor-pointer ${
                    notificationsEnabled ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                >
                  <div
                    className={`bg-white w-4.5 h-4.5 rounded-full shadow-md transform transition-transform duration-200 ${
                      notificationsEnabled ? 'translate-x-5.5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          )}

          {/* TAB 5: THEME SETTINGS */}
          {activeTab === 'theme' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Interface Theme Customizer</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Choose your primary background aesthetic for the Social Circle dashboard.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { id: 'light', label: 'Classic Light', desc: 'Sleek off-white bento grid layout', bg: 'bg-slate-50 border-slate-200' },
                  { id: 'dark', label: 'Obsidian Night', desc: 'Elegant high contrast dark aesthetic', bg: 'bg-slate-950 border-slate-900 text-slate-400' },
                  { id: 'slate', label: 'Midnight Blue', desc: 'Slate-colored design preset', bg: 'bg-slate-800 border-slate-700 text-slate-300' }
                ].map((preset) => {
                  const isSelected = theme === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleUpdateTheme(preset.id)}
                      disabled={updating}
                      className={`rounded-2xl border-2 p-4 text-left flex flex-col justify-between min-h-28 cursor-pointer transition ${
                        isSelected ? 'border-emerald-600 bg-white shadow-md shadow-emerald-50' : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'
                      }`}
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-800 block">{preset.label}</span>
                        <span className="text-[10px] text-slate-400 mt-1 leading-normal block">{preset.desc}</span>
                      </div>
                      <div className="flex justify-end w-full">
                        {isSelected && (
                          <span className="h-5 w-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <Check className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: DANGER ZONE (DELETE ACCOUNT) */}
          {activeTab === 'danger' && (
            <div className="space-y-6">
              <div className="border-b border-rose-50 pb-3">
                <h3 className="text-sm font-bold text-rose-700 flex items-center gap-2">
                  <Trash2 className="h-4.5 w-4.5" />
                  <span>Account Danger Zone</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Irreversible processes that permanently purge data and followers.</p>
              </div>

              <div className="bg-rose-50/30 rounded-2xl border border-rose-100 p-5 space-y-4">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-rose-800 block">Permanently Delete Account</span>
                  <span className="text-[11px] text-slate-500 leading-relaxed block">
                    Purges your login credentials, personal followers connections, historical posts, conversation threads, story media files, and video reels. 
                    This operation is final.
                  </span>
                </div>

                <form onSubmit={handleDeleteAccount} className="space-y-3 pt-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-rose-800 uppercase tracking-wider block">
                      To confirm deletion, type your username <span className="font-bold underline">@{user?.username}</span>:
                    </label>
                    <input
                      type="text"
                      value={confirmUsername}
                      onChange={(e) => {
                        setConfirmUsername(e.target.value);
                        setDeleteConfirmationError('');
                      }}
                      className="w-full sm:max-w-xs bg-white rounded-xl px-4 py-2 text-xs text-slate-800 focus:outline-none border border-rose-200 focus:border-rose-400 transition"
                      placeholder="Type your username here"
                      required
                    />
                  </div>

                  {deleteConfirmationError && (
                    <span className="text-[10px] font-bold text-rose-600 block">{deleteConfirmationError}</span>
                  )}

                  <button
                    type="submit"
                    disabled={updating || confirmUsername.toLowerCase() !== user?.username.toLowerCase()}
                    className="flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-md shadow-rose-600/10 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Delete My Account Permanently</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Status Message Display */}
          {message && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-3.5 mt-5 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
                message.type === 'success'
                  ? 'bg-emerald-50/50 border-emerald-100 text-emerald-800'
                  : 'bg-rose-50/50 border-rose-100 text-rose-800'
              }`}
            >
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>{message.text}</span>
            </motion.div>
          )}

        </div>
      </div>
    </div>
  );
};

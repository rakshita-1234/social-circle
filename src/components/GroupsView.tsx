import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Users, Plus, Search, Shield, Globe, Lock, ArrowLeft, 
  Image as ImageIcon, Heart, MessageSquare, Check, X, 
  UserPlus, LogOut, Trash2, Camera, HelpCircle, AlertCircle, Share2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GroupMember {
  userId: string;
  role: 'admin' | 'moderator' | 'member';
  joinedAt: string;
}

interface GroupPost {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  images: string[];
  likes: string[];
  comments: {
    id: string;
    userId: string;
    username: string;
    userAvatar: string;
    content: string;
    createdAt: string;
  }[];
  createdAt: string;
}

interface Group {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  avatarUrl: string;
  privacy: 'public' | 'private';
  rules: string[];
  admins: string[];
  moderators: string[];
  members: GroupMember[];
  joinRequests: { userId: string; requestedAt: string }[];
  invites: { userId: string; invitedBy: string; invitedAt: string }[];
  posts: GroupPost[];
  createdAt: string;
}

export const GroupsView: React.FC = () => {
  const { user } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'my'>('all');
  const [subTab, setSubTab] = useState<'feed' | 'members' | 'photos' | 'about'>('feed');

  // Modal States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupPrivacy, setNewGroupPrivacy] = useState<'public' | 'private'>('public');
  const [newGroupRules, setNewGroupRules] = useState<string[]>([]);
  const [ruleInput, setRuleInput] = useState('');
  const [newGroupCover, setNewGroupCover] = useState('');
  const [newGroupAvatar, setNewGroupAvatar] = useState('');

  // Group Post Creator State
  const [postContent, setPostContent] = useState('');
  const [postImage, setPostImage] = useState('');
  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});

  // Share and Invite State
  const [inviteUserId, setInviteUserId] = useState('');
  const [notification, setNotification] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchGroups();
  }, [searchQuery]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setNotification({ text, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fetchGroups = async (syncSelected = true) => {
    try {
      setLoading(true);
      const res = await axios.get(`/api/groups?search=${encodeURIComponent(searchQuery)}`);
      setGroups(res.data.groups || []);
      
      // Update selected group safely without stale closure snap-back
      if (syncSelected) {
        setSelectedGroup((prev) => {
          if (!prev) return null;
          return (res.data.groups || []).find((g: Group) => g.id === prev.id) || prev;
        });
      }
    } catch (err) {
      console.error('Failed to fetch groups:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    try {
      const res = await axios.post('/api/groups', {
        name: newGroupName,
        description: newGroupDesc,
        privacy: newGroupPrivacy,
        rules: newGroupRules,
        coverUrl: newGroupCover,
        avatarUrl: newGroupAvatar
      });
      showToast('Group created successfully!');
      setShowCreateModal(false);
      resetCreateForm();
      fetchGroups();
      if (res.data.group) {
        setSelectedGroup(res.data.group);
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to create group', 'error');
    }
  };

  const resetCreateForm = () => {
    setNewGroupName('');
    setNewGroupDesc('');
    setNewGroupPrivacy('public');
    setNewGroupRules([]);
    setRuleInput('');
    setNewGroupCover('');
    setNewGroupAvatar('');
  };

  const handleAddRule = () => {
    if (ruleInput.trim()) {
      setNewGroupRules([...newGroupRules, ruleInput.trim()]);
      setRuleInput('');
    }
  };

  const handleRemoveRule = (idx: number) => {
    setNewGroupRules(newGroupRules.filter((_, i) => i !== idx));
  };

  const handleJoinLeave = async (group: Group) => {
    const isMember = group.members.some(m => m.userId === user?.id);
    try {
      if (isMember) {
        await axios.post(`/api/groups/${group.id}/leave`);
        showToast('You have left the group.');
      } else {
        const res = await axios.post(`/api/groups/${group.id}/join`);
        if (group.privacy === 'private') {
          showToast('Requested to join this private group.');
        } else {
          showToast('Successfully joined the group!');
        }
      }
      fetchGroups();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to perform operation', 'error');
    }
  };

  const handleCreatePost = async () => {
    if (!selectedGroup || !postContent.trim() && !postImage) return;
    try {
      await axios.post(`/api/groups/${selectedGroup.id}/posts`, {
        content: postContent,
        images: postImage ? [postImage] : []
      });
      setPostContent('');
      setPostImage('');
      showToast('Post published to group feed!');
      fetchGroups();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to post', 'error');
    }
  };

  const handleLikePost = async (postId: string) => {
    if (!selectedGroup) return;
    try {
      await axios.post(`/api/groups/${selectedGroup.id}/posts/${postId}/like`);
      fetchGroups();
    } catch (err) {
      console.error('Failed to like post:', err);
    }
  };

  const handleCommentPost = async (postId: string) => {
    const commentText = commentInputs[postId];
    if (!selectedGroup || !commentText?.trim()) return;

    try {
      await axios.post(`/api/groups/${selectedGroup.id}/posts/${postId}/comment`, {
        content: commentText
      });
      setCommentInputs({ ...commentInputs, [postId]: '' });
      fetchGroups();
    } catch (err) {
      console.error('Failed to submit comment:', err);
    }
  };

  const handleInvite = async () => {
    if (!selectedGroup || !inviteUserId.trim()) return;
    try {
      await axios.post(`/api/groups/${selectedGroup.id}/invite`, {
        userId: inviteUserId
      });
      showToast('Invitation sent successfully!');
      setInviteUserId('');
      fetchGroups();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to invite', 'error');
    }
  };

  const handleRequestApproval = async (requesterId: string, action: 'approve' | 'reject') => {
    if (!selectedGroup) return;
    try {
      await axios.post(`/api/groups/${selectedGroup.id}/requests`, {
        userId: requesterId,
        action
      });
      showToast(`Member request ${action}ed`);
      fetchGroups();
    } catch (err) {
      console.error('Failed to process join request:', err);
    }
  };

  const handlePromoteDemote = async (memberId: string, role: 'admin' | 'moderator' | 'member') => {
    if (!selectedGroup) return;
    try {
      await axios.post(`/api/groups/${selectedGroup.id}/roles`, {
        userId: memberId,
        role
      });
      showToast(`Role updated successfully to ${role}!`);
      fetchGroups();
    } catch (err) {
      console.error('Failed to update role:', err);
    }
  };

  const generateShareLink = (group: Group) => {
    const shareUrl = `${window.location.origin}/groups/${group.id}`;
    navigator.clipboard.writeText(shareUrl);
    showToast('Group share link copied to clipboard!');
  };

  const filteredGroups = groups.filter(g => {
    if (activeTab === 'my') {
      return g.members.some(m => m.userId === user?.id);
    }
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-6 min-h-[600px] relative">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 ${
              notification.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                : 'bg-rose-50 text-rose-800 border-rose-100'
            }`}
          >
            <AlertCircle className="h-4 w-4" />
            <span>{notification.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {!selectedGroup ? (
        <div>
          {/* Main Dashboard Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
                <Users className="h-6 w-6 text-emerald-500" />
                Groups & Communities
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Connect with people sharing similar interests</p>
            </div>
            
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              Create Group
            </button>
          </div>

          {/* Search & Tabs */}
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between border-b border-slate-100 pb-4 mb-6">
            <div className="flex bg-slate-100 p-1 rounded-xl w-full md:w-auto">
              <button
                onClick={() => setActiveTab('all')}
                className={`flex-1 md:flex-none px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  activeTab === 'all' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                All Groups
              </button>
              <button
                onClick={() => setActiveTab('my')}
                className={`flex-1 md:flex-none px-4 py-1.5 rounded-lg text-xs font-bold transition ${
                  activeTab === 'my' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                My Groups
              </button>
            </div>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search groups..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 pl-9 pr-4 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          {/* Group Listings */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="border border-slate-100 rounded-2xl p-4 animate-pulse flex gap-4">
                  <div className="w-16 h-16 bg-slate-200 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2 mt-1">
                    <div className="h-4 bg-slate-200 rounded w-1/2" />
                    <div className="h-3 bg-slate-200 rounded w-5/6" />
                    <div className="h-3 bg-slate-200 rounded w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500">No groups found</p>
              <p className="text-xs text-slate-400 mt-1">Create one or modify your search terms</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredGroups.map((group) => {
                const isMember = group.members.some(m => m.userId === user?.id);
                return (
                  <div 
                    key={group.id} 
                    className="group border border-slate-100 rounded-2xl overflow-hidden hover:shadow-md transition-all duration-300 flex flex-col bg-slate-50/50"
                  >
                    <div className="h-20 w-full relative bg-slate-200">
                      <img src={group.coverUrl} alt="" className="w-full h-full object-cover" />
                      <div className="absolute top-2 right-2 bg-white/80 backdrop-blur-sm px-2 py-0.5 rounded-full text-[10px] font-bold text-slate-700 flex items-center gap-1">
                        {group.privacy === 'public' ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                        {group.privacy.toUpperCase()}
                      </div>
                    </div>
                    
                    <div className="p-4 flex gap-4 items-start flex-1">
                      <img 
                        src={group.avatarUrl} 
                        alt="" 
                        className="w-12 h-12 rounded-xl object-cover border-2 border-white -mt-8 shadow shrink-0" 
                      />
                      <div className="min-w-0 flex-1">
                        <h4 
                          onClick={() => setSelectedGroup(group)}
                          className="font-bold text-sm text-slate-800 hover:text-emerald-600 transition cursor-pointer truncate"
                        >
                          {group.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 font-semibold">
                          {group.members.length} member{group.members.length !== 1 ? 's' : ''}
                        </p>
                        <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
                          {group.description || 'No description provided.'}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-slate-100/60 p-3 flex gap-2 justify-end">
                      <button
                        onClick={() => generateShareLink(group)}
                        className="p-2 hover:bg-slate-100 rounded-xl transition text-slate-400 hover:text-slate-600 cursor-pointer"
                        title="Share Group"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => setSelectedGroup(group)}
                        className="text-[11px] font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-200 px-3 py-1.5 rounded-xl transition cursor-pointer"
                      >
                        View Group
                      </button>
                      
                      <button
                        onClick={() => handleJoinLeave(group)}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-xl transition cursor-pointer ${
                          isMember 
                            ? 'bg-slate-200/80 text-slate-700 hover:bg-slate-200' 
                            : 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-sm'
                        }`}
                      >
                        {isMember ? 'Joined' : 'Join'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ================= GROUP DETAILS PAGE ================= */
        <div>
          {/* Back Button */}
          <button
            onClick={() => {
              setSelectedGroup(null);
              fetchGroups(false);
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 mb-4 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Groups
          </button>

          {/* Banner & Cover */}
          <div className="h-48 sm:h-56 w-full rounded-2xl overflow-hidden relative bg-slate-200 border border-slate-100 shadow-sm">
            <img src={selectedGroup.coverUrl} alt="" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            
            <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div className="flex gap-4 items-end">
                <img 
                  src={selectedGroup.avatarUrl} 
                  alt="" 
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-4 border-white/20 shadow-lg" 
                />
                <div>
                  <h3 className="text-lg sm:text-xl font-extrabold tracking-tight">{selectedGroup.name}</h3>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-200">
                    <span className="flex items-center gap-1 bg-white/15 px-2 py-0.5 rounded-full backdrop-blur-sm">
                      {selectedGroup.privacy === 'public' ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                      {selectedGroup.privacy.toUpperCase()}
                    </span>
                    <span>•</span>
                    <span className="font-bold">{selectedGroup.members.length} Member{selectedGroup.members.length !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 self-start sm:self-auto">
                <button
                  onClick={() => generateShareLink(selectedGroup)}
                  className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition text-white cursor-pointer"
                  title="Share Group"
                >
                  <Share2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleJoinLeave(selectedGroup)}
                  className={`text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer backdrop-blur-sm ${
                    selectedGroup.members.some(m => m.userId === user?.id)
                      ? 'bg-white/20 text-white hover:bg-white/30'
                      : 'bg-emerald-500 text-white hover:bg-emerald-600'
                  }`}
                >
                  {selectedGroup.members.some(m => m.userId === user?.id) ? 'Leave Group' : 'Join Group'}
                </button>
              </div>
            </div>
          </div>

          {/* Description & Metadata */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
            
            {/* Sidebar Column */}
            <div className="space-y-6">
              
              {/* About section */}
              <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
                <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">About Group</h4>
                <p className="text-xs text-slate-600 leading-relaxed mt-2.5">
                  {selectedGroup.description || 'No description shared.'}
                </p>
              </div>

              {/* Rules Section */}
              {selectedGroup.rules && selectedGroup.rules.length > 0 && (
                <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Group Rules</h4>
                  <ul className="space-y-2 mt-3 text-xs text-slate-600 list-decimal pl-4 font-medium">
                    {selectedGroup.rules.map((rule, idx) => (
                      <li key={idx} className="pl-1 leading-normal">{rule}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Admin Panel: Invites and Admin tasks (if user is admin) */}
              {selectedGroup.admins.includes(user?.id || '') && (
                <div className="border border-rose-100 rounded-2xl p-4 bg-rose-50/30 space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-rose-700 flex items-center gap-1">
                    <Shield className="h-4 w-4" />
                    Admin Control
                  </h4>
                  
                  {/* Invite members */}
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 block mb-1">Invite member (User ID)</label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Paste user ID here..."
                        value={inviteUserId}
                        onChange={(e) => setInviteUserId(e.target.value)}
                        className="bg-white border border-slate-200 rounded-xl py-1.5 px-3 text-xs flex-1 text-slate-700 focus:outline-none"
                      />
                      <button 
                        onClick={handleInvite}
                        className="bg-slate-900 text-white rounded-xl text-xs font-bold px-3 hover:bg-slate-800 transition cursor-pointer"
                      >
                        Invite
                      </button>
                    </div>
                  </div>

                  {/* Join Requests */}
                  {selectedGroup.joinRequests && selectedGroup.joinRequests.length > 0 && (
                    <div className="pt-2 border-t border-rose-100/60">
                      <h5 className="text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-2">
                        Pending Requests ({selectedGroup.joinRequests.length})
                      </h5>
                      <div className="space-y-2">
                        {selectedGroup.joinRequests.map(req => (
                          <div key={req.userId} className="flex items-center justify-between gap-2 bg-white p-2 rounded-xl border border-slate-100">
                            <span className="text-[10px] font-bold text-slate-600 truncate">ID: {req.userId}</span>
                            <div className="flex gap-1 shrink-0">
                              <button 
                                onClick={() => handleRequestApproval(req.userId, 'approve')}
                                className="p-1 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition"
                              >
                                <Check className="h-3 w-3" />
                              </button>
                              <button 
                                onClick={() => handleRequestApproval(req.userId, 'reject')}
                                className="p-1 bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Core Tabs & Feed Column */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Tab Selector */}
              <div className="flex border-b border-slate-100 gap-4">
                <button
                  onClick={() => setSubTab('feed')}
                  className={`pb-2.5 text-xs font-bold transition-all relative ${
                    subTab === 'feed' ? 'text-emerald-600 font-extrabold border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Group Feed
                </button>
                <button
                  onClick={() => setSubTab('members')}
                  className={`pb-2.5 text-xs font-bold transition-all relative ${
                    subTab === 'members' ? 'text-emerald-600 font-extrabold border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Members ({selectedGroup.members.length})
                </button>
                <button
                  onClick={() => setSubTab('photos')}
                  className={`pb-2.5 text-xs font-bold transition-all relative ${
                    subTab === 'photos' ? 'text-emerald-600 font-extrabold border-b-2 border-emerald-500' : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Photos
                </button>
              </div>

              {/* Tab Rendering */}
              {subTab === 'feed' && (
                <div className="space-y-4">
                  {/* Write post card */}
                  {selectedGroup.members.some(m => m.userId === user?.id) ? (
                    <div className="border border-slate-100 rounded-2xl p-4 bg-white shadow-sm space-y-3">
                      <div className="flex gap-3">
                        <img src={user?.avatarUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
                        <textarea
                          placeholder={`Write something to this group, ${user?.name}...`}
                          value={postContent}
                          onChange={(e) => setPostContent(e.target.value)}
                          rows={2}
                          className="w-full text-xs font-medium text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500/10 resize-none placeholder-slate-400"
                        />
                      </div>
                      
                      {postImage && (
                        <div className="relative inline-block ml-12 rounded-xl overflow-hidden border border-slate-200">
                          <img src={postImage} alt="" className="max-h-24 object-cover" />
                          <button 
                            onClick={() => setPostImage('')}
                            className="absolute top-1 right-1 p-1 bg-black/60 rounded-full text-white hover:bg-black/80"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1 border-t border-slate-50 ml-12">
                        <button
                          onClick={() => {
                            const url = prompt('Enter image URL or base64 data to attach:');
                            if (url) setPostImage(url);
                          }}
                          className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-emerald-600 transition cursor-pointer"
                        >
                          <ImageIcon className="h-4 w-4" />
                          Attach Photo
                        </button>
                        
                        <button
                          onClick={handleCreatePost}
                          className="bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold px-4 py-2 rounded-xl transition cursor-pointer shadow-sm"
                        >
                          Post to Group
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-amber-100 rounded-2xl p-4 bg-amber-50/20 text-center">
                      <AlertCircle className="h-5 w-5 text-amber-500 mx-auto mb-2" />
                      <p className="text-xs font-bold text-amber-800">Preview Mode</p>
                      <p className="text-[11px] text-amber-600 mt-0.5">You must join this group to publish posts or submit comments.</p>
                    </div>
                  )}

                  {/* Posts List */}
                  {selectedGroup.posts && selectedGroup.posts.length > 0 ? (
                    <div className="space-y-4">
                      {selectedGroup.posts.map((post) => {
                        const hasLiked = post.likes?.includes(user?.id || '');
                        return (
                          <div key={post.id} className="border border-slate-100 rounded-2xl p-4 bg-white shadow-sm space-y-3">
                            {/* Author */}
                            <div className="flex items-center gap-3">
                              <img src={post.userAvatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                              <div>
                                <h5 className="text-xs font-bold text-slate-800">{post.username}</h5>
                                <span className="text-[10px] text-slate-400 font-medium">
                                  {new Date(post.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>

                            {/* Content */}
                            <p className="text-xs text-slate-600 leading-relaxed font-medium">
                              {post.content}
                            </p>

                            {/* Attached Image */}
                            {post.images && post.images.length > 0 && (
                              <div className="rounded-xl overflow-hidden max-h-60 bg-slate-100 border border-slate-100 mt-2">
                                <img src={post.images[0]} alt="" className="w-full h-full object-cover" />
                              </div>
                            )}

                            {/* Actions bar */}
                            <div className="flex gap-4 pt-2 border-t border-slate-50 text-[11px] font-bold text-slate-400">
                              <button
                                onClick={() => handleLikePost(post.id)}
                                className={`flex items-center gap-1 transition cursor-pointer ${
                                  hasLiked ? 'text-rose-600' : 'hover:text-slate-600'
                                }`}
                              >
                                <Heart className={`h-4 w-4 ${hasLiked ? 'fill-current' : ''}`} />
                                <span>{post.likes?.length || 0} {(post.likes?.length || 0) === 1 ? 'Like' : 'Likes'}</span>
                              </button>
                              <div className="flex items-center gap-1">
                                <MessageSquare className="h-4 w-4" />
                                <span>{post.comments?.length || 0} {(post.comments?.length || 0) === 1 ? 'Comment' : 'Comments'}</span>
                              </div>
                            </div>

                            {/* Comments section */}
                            {post.comments && post.comments.length > 0 && (
                              <div className="space-y-2 pt-2 border-t border-slate-50 bg-slate-50/30 p-2.5 rounded-xl">
                                {post.comments.map((comm) => (
                                  <div key={comm.id} className="flex gap-2 items-start text-[11px]">
                                    <img src={comm.userAvatar} alt="" className="w-5 h-5 rounded-full object-cover shrink-0 mt-0.5" />
                                    <div className="bg-slate-50 border border-slate-100 p-2 rounded-xl flex-1">
                                      <p className="font-extrabold text-slate-700">{comm.username}</p>
                                      <p className="text-slate-600 mt-0.5 font-medium leading-relaxed">{comm.content}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Add comment box */}
                            {selectedGroup.members.some(m => m.userId === user?.id) && (
                              <div className="flex gap-2 items-center">
                                <input
                                  type="text"
                                  placeholder="Write a comment..."
                                  value={commentInputs[post.id] || ''}
                                  onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleCommentPost(post.id);
                                  }}
                                  className="w-full bg-slate-50 border border-slate-100 rounded-xl py-1.5 px-3 text-[11px] font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500/20"
                                />
                                <button
                                  onClick={() => handleCommentPost(post.id)}
                                  className="bg-emerald-500 text-white rounded-xl text-[11px] font-bold px-3 py-1.5 cursor-pointer hover:bg-emerald-600 transition shadow-sm"
                                >
                                  Reply
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12 border border-slate-100 rounded-2xl bg-slate-50/20">
                      <MessageSquare className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-xs font-bold text-slate-500">Nothing shared yet</p>
                      <p className="text-[10px] text-slate-400 mt-0.5">Be the first to post something to the group!</p>
                    </div>
                  )}
                </div>
              )}

              {subTab === 'members' && (
                <div className="border border-slate-100 rounded-2xl p-4 bg-white shadow-sm space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Roster of Members</h4>
                  <div className="divide-y divide-slate-100">
                    {selectedGroup.members.map((member) => (
                      <div key={member.userId} className="flex items-center justify-between py-2.5 gap-3">
                        <div>
                          <p className="text-xs font-bold text-slate-700">User ID: {member.userId}</p>
                          <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-extrabold uppercase tracking-widest bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                            {member.role.toUpperCase()}
                          </span>
                        </div>
                        
                        {/* Admin actions over roles */}
                        {selectedGroup.admins.includes(user?.id || '') && member.userId !== user?.id && (
                          <div className="flex gap-1">
                            <button
                              onClick={() => handlePromoteDemote(member.userId, 'admin')}
                              className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-lg transition"
                            >
                              Promote Admin
                            </button>
                            <button
                              onClick={() => handlePromoteDemote(member.userId, 'moderator')}
                              className="text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded-lg transition"
                            >
                              Promote Mod
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {subTab === 'photos' && (
                <div className="border border-slate-100 rounded-2xl p-4 bg-white shadow-sm">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-4">Group Photos</h4>
                  {selectedGroup.posts && selectedGroup.posts.some(p => p.images && p.images.length > 0) ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {selectedGroup.posts
                        .filter(p => p.images && p.images.length > 0)
                        .map((post) => (
                          <div key={post.id} className="aspect-square rounded-xl overflow-hidden border border-slate-100 bg-slate-100">
                            <img src={post.images[0]} alt="" className="w-full h-full object-cover hover:scale-105 transition duration-300" />
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-slate-400 text-xs font-medium">
                      No photos uploaded in this group yet.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CREATE GROUP MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-sm tracking-tight flex items-center gap-1.5">
                  <Users className="h-5 w-5 text-emerald-500" />
                  Create a New Community Group
                </h3>
                <button 
                  aria-label="Close create group modal"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 hover:bg-slate-200 rounded-lg transition text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateGroup} className="p-5 space-y-4 overflow-y-auto max-h-[450px]">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Group Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Design Enthusiasts, Rock Climbing Club"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Description</label>
                  <textarea
                    placeholder="What is this group about? Share topics, goals..."
                    value={newGroupDesc}
                    onChange={(e) => setNewGroupDesc(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Privacy</label>
                    <select
                      value={newGroupPrivacy}
                      onChange={(e) => setNewGroupPrivacy(e.target.value as 'public' | 'private')}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none"
                    >
                      <option value="public">Public (anyone can join)</option>
                      <option value="private">Private (requires approval)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Group Avatar Image URL</label>
                    <input
                      type="text"
                      placeholder="https://example.com/avatar.jpg"
                      value={newGroupAvatar}
                      onChange={(e) => setNewGroupAvatar(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Group Cover Banner URL</label>
                  <input
                    type="text"
                    placeholder="https://example.com/cover.jpg"
                    value={newGroupCover}
                    onChange={(e) => setNewGroupCover(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                  />
                </div>

                {/* Add rules */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Rules & Guidelines</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="e.g. Be respectful and constructive"
                      value={ruleInput}
                      onChange={(e) => setRuleInput(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                    <button
                      type="button"
                      onClick={handleAddRule}
                      className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold px-4 cursor-pointer"
                    >
                      Add Rule
                    </button>
                  </div>

                  {newGroupRules.length > 0 && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                      {newGroupRules.map((rule, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs text-slate-600">
                          <span className="truncate pr-4 font-semibold">{idx + 1}. {rule}</span>
                          <button 
                            type="button" 
                            onClick={() => handleRemoveRule(idx)}
                            className="text-slate-400 hover:text-rose-500"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-50 px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition cursor-pointer shadow-sm shadow-emerald-500/15"
                  >
                    Launch Group
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

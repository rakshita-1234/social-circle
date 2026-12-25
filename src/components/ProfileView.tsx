import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useCall } from '../context/CallContext';
import { useSocket } from '../context/SocketContext';
import { Post, User, Reel } from '../types';
import { PostCard } from './PostCard';
import { 
  Edit, 
  Camera, 
  MessageSquare, 
  Check, 
  UserPlus, 
  UserMinus, 
  X, 
  Users, 
  Globe, 
  MapPin, 
  Film, 
  Bookmark, 
  Grid, 
  Play, 
  Pause, 
  Eye,
  MessageCircle,
  Sparkles,
  Phone,
  Video,
  Heart,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProfileViewProps {
  userId: string;
  onNavigateToChat: (userId: string) => void;
  onNavigateToProfile: (userId: string) => void;
}

type ProfileTab = 'posts' | 'reels' | 'saved';

export const ProfileView: React.FC<ProfileViewProps> = ({ userId, onNavigateToChat, onNavigateToProfile }) => {
  const { user: currentUser, updateProfile, refreshUser } = useAuth();
  const { startCall } = useCall();
  const { registerActivityListener } = useSocket();
  
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  // Tabs structure
  const [activeTab, setActiveTab] = useState<ProfileTab>('posts');
  const [userReels, setUserReels] = useState<Reel[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [savedReels, setSavedReels] = useState<Reel[]>([]);
  const [savedToggle, setSavedToggle] = useState<'posts' | 'reels'>('posts');
  const [loadingReels, setLoadingReels] = useState(false);
  const [loadingSaved, setLoadingSaved] = useState(false);

  // Follow states
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);

  // Overlay states for follower/following listing
  const [showFollowersList, setShowFollowersList] = useState(false);
  const [showFollowingList, setShowFollowingList] = useState(false);
  const [followDialogUsers, setFollowDialogUsers] = useState<User[]>([]);
  const [loadingFollowList, setLoadingFollowList] = useState(false);

  // Editing profile modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editCover, setEditCover] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [updating, setUpdating] = useState(false);
  const [editError, setEditError] = useState('');

  // Selected Playable Reel Modal
  const [selectedReel, setSelectedReel] = useState<Reel | null>(null);
  const [selectedReelIsPlaying, setSelectedReelIsPlaying] = useState(false);
  const [newReelComment, setNewReelComment] = useState('');
  const selectedReelVideoRef = React.useRef<HTMLVideoElement>(null);

  // Stock profile presets for quick editing
  const AVATAR_PRESETS = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80',
  ];

  const COVER_PRESETS = [
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1557683316-973673baf926?auto=format&fit=crop&w=1200&q=80',
  ];

  const isSelf = currentUser && currentUser.id === userId;

  const fetchProfileAndPosts = async () => {
    setLoading(true);
    try {
      // Get user profile
      const userRes = await axios.get(`/api/users/profile/${userId}`);
      setProfileUser(userRes.data.user);
      
      // Update follower details
      const followers = userRes.data.user.followers || [];
      setFollowersCount(followers.length);
      if (currentUser) {
        setIsFollowing(followers.includes(currentUser.id));
      }

      // Get user posts
      const postsRes = await axios.get(`/api/posts/user/${userId}`);
      setPosts(postsRes.data.posts);
    } catch (err) {
      console.error('Failed to load profile context:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileAndPosts();
  }, [userId]);

  useEffect(() => {
    setActiveTab('posts'); // reset active tab only when switching profiles
  }, [userId]);

  // Live sync profile counts, posts, reels, and edits across tabs/users
  useEffect(() => {
    return registerActivityListener((evt) => {
      if (evt.type === 'follow_toggled') {
        if (evt.targetUserId === userId) {
          setFollowersCount(evt.followersCount);
          if (currentUser && evt.actorId === currentUser.id) {
            setIsFollowing(evt.isFollowing);
          }
          setProfileUser(prev => {
            if (!prev) return prev;
            const followers = prev.followers || [];
            const nextFollowers = evt.isFollowing
              ? (followers.includes(evt.actorId) ? followers : [...followers, evt.actorId])
              : followers.filter(id => id !== evt.actorId);
            return { ...prev, followers: nextFollowers };
          });
        }
        if (evt.actorId === userId) {
          setProfileUser(prev => {
            if (!prev) return prev;
            const following = prev.following || [];
            const nextFollowing = evt.isFollowing
              ? (following.includes(evt.targetUserId) ? following : [...following, evt.targetUserId])
              : following.filter(id => id !== evt.targetUserId);
            return { ...prev, following: nextFollowing };
          });
        }
      } else if (evt.type === 'post_created' && evt.post?.userId === userId) {
        setPosts(prev => (prev.some(p => p.id === evt.post.id) ? prev : [evt.post, ...prev]));
      } else if (evt.type === 'post_updated' && evt.post) {
        setPosts(prev => prev.map(p => (p.id === evt.post.id ? { ...p, ...evt.post } : p)));
      } else if (evt.type === 'post_deleted' && evt.postId) {
        setPosts(prev => prev.filter(p => p.id !== evt.postId));
        setSavedPosts(prev => prev.filter(p => p.id !== evt.postId));
      } else if (evt.type === 'post_liked' && evt.postId) {
        setPosts(prev => prev.map(p => (p.id === evt.postId ? { ...p, likes: evt.likes } : p)));
      } else if (evt.type === 'profile_updated' && evt.user?.id === userId) {
        setProfileUser(prev => (prev ? { ...prev, ...evt.user } : evt.user));
      } else if (evt.type === 'reel_created' && evt.reel?.userId === userId) {
        setUserReels(prev => (prev.some(r => r.id === evt.reel.id) ? prev : [evt.reel, ...prev]));
      } else if (evt.type === 'reel_deleted' && evt.reelId) {
        setUserReels(prev => prev.filter(r => r.id !== evt.reelId));
        setSavedReels(prev => prev.filter(r => r.id !== evt.reelId));
      }
    });
  }, [userId, currentUser?.id]);

  // Fetch tab contents when clicking reels or saved
  useEffect(() => {
    if (activeTab === 'reels') {
      setLoadingReels(true);
      axios.get(`/api/reels?userId=${userId}`)
        .then(res => {
          setUserReels(res.data.reels || []);
        })
        .catch(err => console.error(err))
        .finally(() => setLoadingReels(false));
    } else if (activeTab === 'saved' && isSelf) {
      setLoadingSaved(true);
      Promise.all([
        axios.get(`/api/posts/saved`),
        axios.get(`/api/reels?saved=true`)
      ]).then(([postsRes, reelsRes]) => {
        setSavedPosts(postsRes.data.posts || []);
        setSavedReels(reelsRes.data.reels || []);
      }).catch(err => console.error(err))
        .finally(() => setLoadingSaved(false));
    }
  }, [activeTab, userId, isSelf]);

  const handleFollowToggle = async () => {
    if (!currentUser || !profileUser) return;
    
    // Optimistic state
    const originalFollowing = isFollowing;
    setIsFollowing(!originalFollowing);
    setFollowersCount(prev => originalFollowing ? prev - 1 : prev + 1);

    try {
      const res = await axios.post(`/api/users/follow/${profileUser.id}`);
      setIsFollowing(res.data.isFollowing);
      setFollowersCount(res.data.followersCount);
      
      // Refresh current user auth profile to update global context
      refreshUser();
    } catch (err) {
      console.error('Follow toggle request failed:', err);
      // rollback
      setIsFollowing(originalFollowing);
      setFollowersCount(profileUser.followers?.length || 0);
    }
  };

  const handleLoadFollowers = async () => {
    if (!profileUser) return;
    setShowFollowersList(true);
    setLoadingFollowList(true);
    try {
      const res = await axios.get(`/api/users/${profileUser.id}/followers`);
      setFollowDialogUsers(res.data.users);
    } catch (err) {
      console.error('Failed to fetch followers list:', err);
    } finally {
      setLoadingFollowList(false);
    }
  };

  const handleLoadFollowing = async () => {
    if (!profileUser) return;
    setShowFollowingList(true);
    setLoadingFollowList(true);
    try {
      const res = await axios.get(`/api/users/${profileUser.id}/following`);
      setFollowDialogUsers(res.data.users);
    } catch (err) {
      console.error('Failed to fetch following list:', err);
    } finally {
      setLoadingFollowList(false);
    }
  };

  const handleOpenEdit = () => {
    if (!profileUser) return;
    setEditName(profileUser.name);
    setEditBio(profileUser.bio);
    setEditUsername(profileUser.username);
    setEditAvatar(profileUser.avatarUrl);
    setEditCover(profileUser.coverUrl);
    setEditWebsite(profileUser.website || '');
    setEditLocation(profileUser.location || '');
    setEditError('');
    setShowEditModal(true);
  };

  const handleUpdateProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    setEditError('');

    try {
      // Call update profile
      const result = await updateProfile({
        name: editName,
        bio: editBio,
        username: editUsername,
        avatarUrl: editAvatar,
        coverUrl: editCover,
        website: editWebsite,
        location: editLocation
      });

      if (result.success) {
        setShowEditModal(false);
        fetchProfileAndPosts();
      } else {
        setEditError(result.error || 'Failed to update profile.');
      }
    } catch (err) {
      setEditError('An unexpected error occurred saving changes.');
    } finally {
      setUpdating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, target: 'avatar' | 'cover') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'avatar') {
          setEditAvatar(reader.result);
        } else {
          setEditCover(reader.result);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // Playable Reel Modal Handlers
  const handleOpenReelModal = (reel: Reel) => {
    setSelectedReel(reel);
    setSelectedReelIsPlaying(true);
    // Log view count to backend
    axios.post(`/api/reels/${reel.id}/view`).catch(err => console.error(err));
  };

  const toggleSelectedReelPlay = () => {
    const video = selectedReelVideoRef.current;
    if (!video) return;

    if (selectedReelIsPlaying) {
      video.pause();
      setSelectedReelIsPlaying(false);
    } else {
      video.play().then(() => setSelectedReelIsPlaying(true)).catch(() => setSelectedReelIsPlaying(false));
    }
  };

  const handleLikeSelectedReel = async () => {
    if (!selectedReel || !currentUser) return;
    try {
      const res = await axios.post(`/api/reels/${selectedReel.id}/like`);
      setSelectedReel(prev => prev ? { ...prev, likes: res.data.likes } : null);
      // Sync list
      setUserReels(prev => prev.map(r => r.id === selectedReel.id ? { ...r, likes: res.data.likes } : r));
    } catch (err) {
      console.error(err);
    }
  };

  const handleCommentSelectedReelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReel || !newReelComment.trim()) return;

    try {
      const res = await axios.post(`/api/reels/${selectedReel.id}/comment`, { content: newReelComment });
      setSelectedReel(prev => prev ? { ...prev, comments: res.data.comments } : null);
      setUserReels(prev => prev.map(r => r.id === selectedReel.id ? { ...r, comments: res.data.comments } : r));
      setNewReelComment('');
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && !profileUser) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="rounded-2xl bg-white border border-slate-100 p-8 text-center shadow-sm max-w-lg mx-auto mt-10">
        <h3 className="text-sm font-bold text-slate-800">User Profile Not Found</h3>
        <p className="text-xs text-slate-400 mt-2">The user handle you are looking for may have been deactivated or renamed.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Upper Profile Branding Block: Covers and Avatars */}
      <div className="rounded-3xl border border-slate-100 bg-white shadow-sm overflow-hidden relative">
        {/* Cover Photo */}
        <div className="h-44 sm:h-56 bg-slate-100 relative">
          <img
            src={profileUser.coverUrl}
            alt="Profile Cover"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Profile Details Overlay Section */}
        <div className="px-6 pb-6 relative">
          {/* Avatar frame overlaying cover boundary */}
          <div className="absolute -top-16 left-6 p-1.5 bg-white rounded-full shadow-md shrink-0">
            <img
              src={profileUser.avatarUrl}
              alt={profileUser.name}
              referrerPolicy="no-referrer"
              className="h-24 w-24 sm:h-28 sm:w-28 rounded-full object-cover border border-slate-100"
            />
          </div>

          {/* Action Row */}
          <div className="flex justify-end pt-4 gap-2">
            {isSelf ? (
              <button
                onClick={handleOpenEdit}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <Edit className="h-4 w-4" />
                <span>Edit Profile</span>
              </button>
            ) : (
              <>
                <button
                  onClick={handleFollowToggle}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isFollowing
                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/10'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <UserMinus className="h-4 w-4" />
                      <span>Unfollow</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
                
                <button
                  onClick={() => onNavigateToChat(profileUser.id)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold transition cursor-pointer"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Direct Message</span>
                </button>

                <button
                  onClick={() => startCall(profileUser.id, 'voice')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
                  title="Voice Call"
                >
                  <Phone className="h-4 w-4" />
                  <span>Voice Call</span>
                </button>

                <button
                  onClick={() => startCall(profileUser.id, 'video')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
                  title="Video Call"
                >
                  <Video className="h-4 w-4" />
                  <span>Video Call</span>
                </button>
              </>
            )}
          </div>

          {/* User Bio and Meta Info */}
          <div className="mt-8">
            <div className="flex items-center gap-1.5">
              <h2 className="text-xl font-bold font-display text-slate-800">{profileUser.name}</h2>
              {profileUser.isPrivate && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[9px] font-bold text-slate-500 uppercase tracking-wider">
                  Private
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">@{profileUser.username}</p>
            
            <p className="mt-3.5 text-slate-700 text-sm leading-relaxed max-w-xl whitespace-pre-wrap">{profileUser.bio}</p>

            {/* WEBSITE & LOCATION */}
            {(profileUser.location || profileUser.website) && (
              <div className="flex flex-wrap gap-4 mt-3.5 text-xs font-medium text-slate-500">
                {profileUser.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    <span>{profileUser.location}</span>
                  </span>
                )}
                {profileUser.website && (
                  <a
                    href={profileUser.website.startsWith('http') ? profileUser.website : `https://${profileUser.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-emerald-600 hover:underline"
                  >
                    <Globe className="h-4 w-4 text-emerald-500" />
                    <span>{profileUser.website}</span>
                  </a>
                )}
              </div>
            )}

            {/* Followers metrics dialog triggers */}
            <div className="mt-5 flex items-center gap-6 border-t border-slate-50 pt-5">
              <button
                onClick={handleLoadFollowers}
                className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition font-semibold cursor-pointer"
              >
                <Users className="h-4.5 w-4.5 text-slate-400" />
                <span><strong className="text-slate-800">{followersCount}</strong> Followers</span>
              </button>

              <button
                onClick={handleLoadFollowing}
                className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition font-semibold cursor-pointer"
              >
                <Users className="h-4.5 w-4.5 text-slate-400" />
                <span><strong className="text-slate-800">{profileUser.following?.length || 0}</strong> Following</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Tabs navigation panel */}
      <div className="flex border-b border-slate-100 bg-white rounded-2xl p-1.5 shadow-sm">
        <button
          onClick={() => setActiveTab('posts')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'posts' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Grid className="h-4.5 w-4.5" />
          <span>Posts ({posts.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('reels')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'reels' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'
          }`}
        >
          <Film className="h-4.5 w-4.5" />
          <span>Reels</span>
        </button>

        {isSelf && (
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'saved' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="h-4.5 w-4.5" />
            <span>Saved Content</span>
          </button>
        )}
      </div>

      {/* TAB CONTENT TIMELINES */}
      <div className="space-y-4">
        
        {/* POSTS TIMELINE */}
        {activeTab === 'posts' && (
          <div className="space-y-4">
            {posts.length === 0 ? (
              <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-xs font-semibold text-slate-400 leading-normal">
                No posts published on this timeline yet.
              </div>
            ) : (
              posts.map(post => (
                <PostCard
                  key={post.id}
                  post={post}
                  onPostDeleted={(deletedId) => setPosts(prev => prev.filter(p => p.id !== deletedId))}
                  onNavigateToProfile={onNavigateToProfile}
                />
              ))
            )}
          </div>
        )}

        {/* REELS TIMELINE (GRID OF VIDEO TILES) */}
        {activeTab === 'reels' && (
          <div>
            {loadingReels ? (
              <div className="flex justify-center py-12">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              </div>
            ) : userReels.length === 0 ? (
              <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-xs font-semibold text-slate-400 leading-normal">
                No short creative reels published by this creator.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {userReels.map((reel) => (
                  <div
                    key={reel.id}
                    onClick={() => handleOpenReelModal(reel)}
                    className="relative aspect-[9/16] bg-slate-950 rounded-2xl overflow-hidden cursor-pointer group shadow-sm border border-slate-100/50"
                  >
                    <video
                      src={reel.videoUrl}
                      poster={reel.thumbnailUrl}
                      muted
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    
                    {/* Hover Stats overlay */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3 text-white pointer-events-none">
                      <p className="text-[10px] font-semibold truncate leading-normal">{reel.caption}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-[10px] font-bold">
                        <span className="flex items-center gap-1">
                          <Eye className="h-3 w-3" />
                          <span>{reel.views?.length || 0}</span>
                        </span>
                        <span className="flex items-center gap-1">
                          <Heart className="h-3 w-3 text-rose-400" />
                          <span>{reel.likes.length}</span>
                        </span>
                      </div>
                    </div>

                    {/* Classic Play icon badge */}
                    <div className="absolute top-2.5 right-2.5 h-6 w-6 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white">
                      <Play className="h-3 w-3 fill-current ml-0.5" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SAVED TIMELINE */}
        {activeTab === 'saved' && (
          <div className="space-y-5">
            {/* Saved subtoggle */}
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setSavedToggle('posts')}
                className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase transition ${
                  savedToggle === 'posts' 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                Saved Posts
              </button>
              <button
                onClick={() => setSavedToggle('reels')}
                className={`px-4 py-1.5 rounded-full text-[10px] font-bold tracking-wider uppercase transition ${
                  savedToggle === 'reels' 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                Saved Reels
              </button>
            </div>

            {loadingSaved ? (
              <div className="flex justify-center py-12">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
              </div>
            ) : savedToggle === 'posts' ? (
              <div className="space-y-4">
                {savedPosts.length === 0 ? (
                  <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-xs font-semibold text-slate-400 leading-normal">
                    No saved posts available.
                  </div>
                ) : (
                  savedPosts.map(post => (
                    <PostCard
                      key={post.id}
                      post={post}
                      initialIsSaved={true}
                      onPostDeleted={(deletedId) => setSavedPosts(prev => prev.filter(p => p.id !== deletedId))}
                      onNavigateToProfile={onNavigateToProfile}
                    />
                  ))
                )}
              </div>
            ) : (
              <div>
                {savedReels.length === 0 ? (
                  <div className="rounded-2xl border border-slate-100 bg-white p-12 text-center text-xs font-semibold text-slate-400 leading-normal">
                    No saved reels available.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    {savedReels.map((reel) => (
                      <div
                        key={reel.id}
                        onClick={() => handleOpenReelModal(reel)}
                        className="relative aspect-[9/16] bg-slate-950 rounded-2xl overflow-hidden cursor-pointer group shadow-sm border border-slate-100/50"
                      >
                        <video
                          src={reel.videoUrl}
                          poster={reel.thumbnailUrl}
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                        
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3 text-white pointer-events-none">
                          <p className="text-[10px] font-semibold truncate leading-normal">{reel.caption}</p>
                          <div className="flex items-center gap-3 mt-1.5 text-[10px] font-bold">
                            <span className="flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              <span>{reel.views?.length || 0}</span>
                            </span>
                            <span className="flex items-center gap-1">
                              <Check className="h-3 w-3 text-rose-400" />
                              <span>{reel.likes.length} L</span>
                            </span>
                          </div>
                        </div>

                        <div className="absolute top-2.5 right-2.5 h-6 w-6 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white">
                          <Play className="h-3 w-3 fill-current ml-0.5" />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Followers / Following Overlays dialog list */}
      <AnimatePresence>
        {(showFollowersList || showFollowingList) && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-50 bg-slate-50">
                <h3 className="text-sm font-bold text-slate-800">
                  {showFollowersList ? 'Followers List' : 'Following List'}
                </h3>
                <button
                  onClick={() => { setShowFollowersList(false); setShowFollowingList(false); }}
                  className="p-1 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto max-h-80 divide-y divide-slate-50">
                {loadingFollowList ? (
                  <div className="flex justify-center py-8">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                  </div>
                ) : followDialogUsers.length === 0 ? (
                  <div className="text-center py-8 text-xs font-semibold text-slate-400">
                    No users listed.
                  </div>
                ) : (
                  followDialogUsers.map(fUser => (
                    <div
                      key={fUser.id}
                      onClick={() => {
                        onNavigateToProfile(fUser.id);
                        setShowFollowersList(false);
                        setShowFollowingList(false);
                      }}
                      className="flex items-center gap-3 py-2.5 hover:bg-slate-50 px-2 rounded-xl cursor-pointer transition-colors"
                    >
                      <img src={fUser.avatarUrl} alt={fUser.name} className="h-8 w-8 rounded-full object-cover border border-slate-100 shrink-0" />
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="text-xs font-bold text-slate-800 truncate leading-tight">{fUser.name}</span>
                        <span className="text-[10px] text-slate-400">@{fUser.username}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Editing Profile Modal overlay */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md max-h-[90vh] bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-100 flex flex-col animate-in"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 shrink-0">
              <h3 className="text-sm font-bold text-slate-800">Edit Profile Details</h3>
              <button
                aria-label="Close edit profile modal"
                onClick={() => setShowEditModal(false)}
                className="p-1 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleUpdateProfileSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {editError && (
                <div className="p-3 bg-rose-50 border border-rose-100 text-xs font-semibold text-rose-600 rounded-xl">
                  {editError}
                </div>
              )}

              {/* Avatar Photo customization */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Avatar Profile Photo</span>
                <div className="flex items-center gap-4">
                  <div className="relative h-14 w-14 rounded-full overflow-hidden bg-slate-100 border border-slate-200">
                    <img src={editAvatar} alt="Edit Avatar" className="w-full h-full object-cover" />
                    <label className="absolute inset-0 bg-black/40 flex items-center justify-center text-white cursor-pointer opacity-0 hover:opacity-100 transition-opacity">
                      <Camera className="h-5 w-5" />
                      <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'avatar')} className="hidden" />
                    </label>
                  </div>

                  <div className="flex gap-2">
                    {AVATAR_PRESETS.map((p, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => setEditAvatar(p)}
                        className={`h-9 w-9 rounded-full overflow-hidden border transition ${
                          editAvatar === p ? 'ring-2 ring-emerald-500 border-transparent' : 'border-slate-200 hover:opacity-80'
                        }`}
                      >
                        <img src={p} alt="Preset Avatar" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cover photo customizer */}
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Cover Header Image</span>
                <div className="space-y-2">
                  <div className="h-20 rounded-xl overflow-hidden bg-slate-100 relative border border-slate-200">
                    <img src={editCover} alt="Edit Cover" className="w-full h-full object-cover" />
                    <label className="absolute inset-0 bg-black/30 flex items-center justify-center text-white cursor-pointer opacity-0 hover:opacity-100 transition-opacity">
                      <Camera className="h-5 w-5" />
                      <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'cover')} className="hidden" />
                    </label>
                  </div>

                  <div className="flex gap-2 justify-center">
                    {COVER_PRESETS.map((p, pIdx) => (
                      <button
                        key={pIdx}
                        type="button"
                        onClick={() => setEditCover(p)}
                        className={`h-8 w-14 rounded-lg overflow-hidden border transition ${
                          editCover === p ? 'ring-2 ring-emerald-500 border-transparent' : 'border-slate-100 hover:opacity-80'
                        }`}
                      >
                        <img src={p} alt="Preset Cover" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Text Fields updates */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Username Handle</label>
                  <input
                    type="text"
                    required
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Website Link</label>
                  <input
                    type="text"
                    value={editWebsite}
                    onChange={(e) => setEditWebsite(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. yourportfolio.com"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Physical Location</label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. Paris, France"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Short Bio</label>
                  <textarea
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 p-3.5 text-xs focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={updating}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-xs disabled:opacity-50 cursor-pointer"
              >
                {updating ? 'Saving Profile Changes...' : 'Save All Changes'}
              </button>
            </form>
          </motion.div>
        </div>
      )}

      {/* SINGLE REEL MODAL PLAYER */}
      <AnimatePresence>
        {selectedReel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-4xl bg-black rounded-3xl overflow-hidden shadow-2xl flex flex-col md:flex-row h-[85vh] border border-slate-800"
            >
              {/* Left Column: Video element */}
              <div className="flex-1 relative bg-slate-950 flex items-center justify-center overflow-hidden">
                <video
                  ref={selectedReelVideoRef}
                  src={selectedReel.videoUrl}
                  poster={selectedReel.thumbnailUrl}
                  loop
                  playsInline
                  autoPlay
                  onClick={toggleSelectedReelPlay}
                  className="w-full h-full object-contain cursor-pointer"
                />

                {/* Controls overlay */}
                <div className="absolute top-4 left-4 h-8 px-3 rounded-full bg-black/45 backdrop-blur-md text-white/90 text-[10px] font-bold flex items-center gap-1">
                  <Play className="h-3.5 w-3.5 fill-current text-emerald-400" />
                  <span>Now Playing Reel</span>
                </div>

                <div 
                  onClick={toggleSelectedReelPlay}
                  className="absolute inset-0 flex items-center justify-center bg-black/10 opacity-0 hover:opacity-100 transition-opacity pointer-events-none"
                >
                  <div className="h-14 w-14 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white">
                    {selectedReelIsPlaying ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-1" />}
                  </div>
                </div>
              </div>

              {/* Right Column: Info & Comments Panel */}
              <div className="w-full md:w-80 shrink-0 bg-white flex flex-col h-full">
                
                {/* Header (User profile info) */}
                <div className="flex items-center justify-between p-4 border-b border-slate-100 shrink-0 bg-slate-50/50">
                  <div className="flex items-center gap-2.5">
                    <img src={selectedReel.userAvatar} alt={selectedReel.username} className="h-8 w-8 rounded-full object-cover border" />
                    <div>
                      <span className="text-xs font-bold text-slate-800 leading-tight block">@{selectedReel.username}</span>
                      <span className="text-[9px] text-slate-400">Published Reel</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedReel(null)}
                    className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                {/* Caption Detail */}
                <div className="p-4 border-b border-slate-50 bg-white select-none">
                  <p className="text-xs text-slate-700 leading-normal font-medium">{selectedReel.caption}</p>
                  
                  {/* Likes and stats metrics */}
                  <div className="flex items-center gap-4 mt-3 pt-2.5 border-t border-slate-50 text-slate-400 text-[10px]">
                    <button 
                      onClick={handleLikeSelectedReel}
                      className={`flex items-center gap-1 font-bold ${selectedReel.likes.includes(currentUser?.id || '') ? 'text-rose-600' : 'hover:text-slate-600'}`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${selectedReel.likes.includes(currentUser?.id || '') ? 'fill-current' : ''}`} />
                      <span>{selectedReel.likes.length} {selectedReel.likes.length === 1 ? 'Like' : 'Likes'}</span>
                    </button>
                    <span className="flex items-center gap-1 font-bold">
                      <Eye className="h-3.5 w-3.5" />
                      <span>{selectedReel.views?.length || 0} Views</span>
                    </span>
                  </div>
                </div>

                {/* Comments List */}
                <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-50 bg-slate-50/20">
                  {selectedReel.comments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <MessageCircle className="h-8 w-8 text-slate-200" />
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5">No comments yet</span>
                    </div>
                  ) : (
                    selectedReel.comments.map((cmt) => (
                      <div key={cmt.id} className="flex gap-2.5 py-2.5 first:pt-0">
                        <img src={cmt.userAvatar} alt={cmt.username} className="h-7.5 w-7.5 rounded-full object-cover border shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <span className="text-xs font-bold text-slate-800 leading-tight block">@{cmt.username}</span>
                          <p className="text-[10.5px] text-slate-600 mt-0.5 leading-normal break-words">{cmt.content}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Add comment submit */}
                <form onSubmit={handleCommentSelectedReelSubmit} className="p-3 border-t border-slate-100 bg-slate-50 flex gap-2 shrink-0">
                  <input
                    type="text"
                    value={newReelComment}
                    onChange={(e) => setNewReelComment(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs focus:outline-none"
                    required
                  />
                  <button type="submit" aria-label="Send comment" className="p-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 cursor-pointer shrink-0">
                    <Send className="h-4 w-4" />
                  </button>
                </form>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

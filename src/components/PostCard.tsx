import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useSocket, emitLocalActivity } from '../context/SocketContext';
import { Heart, MessageCircle, MoreHorizontal, Edit, Trash2, Send, X, Globe, MessageSquare, Bookmark, Crown } from 'lucide-react';
import { Post, Comment } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface PostCardProps {
  post: Post;
  onPostDeleted: (postId: string) => void;
  onNavigateToProfile: (userId: string) => void;
  initialIsSaved?: boolean;
}

export const PostCard: React.FC<PostCardProps> = ({ post, onPostDeleted, onNavigateToProfile, initialIsSaved }) => {
  const { user } = useAuth();
  const { registerActivityListener } = useSocket();
  
  // Content State (avoid mutating prop)
  const [content, setContent] = useState(post.content);

  // Like States
  const [likes, setLikes] = useState<string[]>(post.likes || []);
  const [isLiked, setIsLiked] = useState(user ? (post.likes || []).includes(user.id) : false);
  const [likeLoading, setLikeLoading] = useState(false);

  // Saved States
  const [isSaved, setIsSaved] = useState(Boolean(initialIsSaved));
  const [saveLoading, setSaveLoading] = useState(false);

  // Comment States
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsCount, setCommentsCount] = useState<number>(post.commentsCount ?? 0);
  const [showComments, setShowComments] = useState(false);
  const [newCommentText, setNewCommentText] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);

  // Menu Dropdown and Edit States
  const [showMenu, setShowMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(post.content);
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setLikes(post.likes || []);
      setIsLiked((post.likes || []).includes(user.id));
    }
  }, [post.likes, user]);

  useEffect(() => {
    setContent(post.content);
    setEditText(post.content);
  }, [post.content]);

  useEffect(() => {
    if (post.commentsCount !== undefined) {
      setCommentsCount(post.commentsCount);
    }
  }, [post.commentsCount]);

  // Live sync likes, edits, and comments for this post across tabs/users
  useEffect(() => {
    return registerActivityListener((evt) => {
      if (evt.postId !== post.id && evt.post?.id !== post.id) return;
      if (evt.type === 'post_liked' && Array.isArray(evt.likes)) {
        setLikes(evt.likes);
        if (user) setIsLiked(evt.likes.includes(user.id));
      } else if (evt.type === 'post_updated' && evt.post) {
        setContent(evt.post.content);
        setEditText(evt.post.content);
      } else if (evt.type === 'comment_created' && evt.comment) {
        setComments(prev => (prev.some(c => c.id === evt.comment.id) ? prev : [...prev, evt.comment]));
        if (typeof evt.commentsCount === 'number') setCommentsCount(evt.commentsCount);
      } else if (evt.type === 'comment_deleted' && evt.commentId) {
        setComments(prev => prev.filter(c => c.id !== evt.commentId));
        if (typeof evt.commentsCount === 'number') setCommentsCount(evt.commentsCount);
      }
    });
  }, [post.id, user?.id]);

  useEffect(() => {
    if (initialIsSaved !== undefined) {
      setIsSaved(initialIsSaved);
      return;
    }
    if (post.isAd) return;
    const checkSavedStatus = async () => {
      try {
        const res = await axios.get('/api/posts/saved');
        const savedPostsList = res.data.posts || [];
        const found = savedPostsList.some((p: any) => p.id === post.id);
        setIsSaved(found);
      } catch (err) {
        console.error('Failed to check saved status:', err);
      }
    };
    if (user) {
      checkSavedStatus();
    }
  }, [post.id, post.isAd, user, initialIsSaved]);

  const handleLike = async () => {
    if (!user || likeLoading) return;
    setLikeLoading(true);

    // Optimistic Update
    const originallyLiked = isLiked;
    setIsLiked(!originallyLiked);
    setLikes(prev => originallyLiked ? prev.filter(id => id !== user.id) : [...prev, user.id]);

    try {
      const res = await axios.post(`/api/posts/${post.id}/like`);
      setLikes(res.data.likes);
      setIsLiked(res.data.isLiked);
    } catch (err) {
      console.error('Failed to toggle like:', err);
      // Rollback
      setIsLiked(originallyLiked);
      setLikes(post.likes || []);
    } finally {
      setLikeLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user || saveLoading) return;
    setSaveLoading(true);

    // Optimistic Update
    const originallySaved = isSaved;
    setIsSaved(!originallySaved);

    try {
      const res = await axios.post(`/api/posts/${post.id}/save`);
      setIsSaved(res.data.isSaved);
      emitLocalActivity('activity_update', { type: 'post_saved', postId: post.id, isSaved: res.data.isSaved });
    } catch (err) {
      console.error('Failed to toggle save post:', err);
      setIsSaved(originallySaved); // rollback
    } finally {
      setSaveLoading(false);
    }
  };

  const fetchComments = async () => {
    setCommentsLoading(true);
    try {
      const res = await axios.get(`/api/comments/post/${post.id}`);
      const list = res.data.comments || [];
      setComments(list);
      setCommentsCount(list.length);
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setCommentsLoading(false);
    }
  };

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentText.trim()) return;

    const commentContent = newCommentText;
    setNewCommentText('');

    try {
      const res = await axios.post(`/api/comments/post/${post.id}`, { content: commentContent });
      setComments(prev => (prev.some(c => c.id === res.data.comment.id) ? prev : [...prev, res.data.comment]));
      if (typeof res.data.commentsCount === 'number') {
        setCommentsCount(res.data.commentsCount);
      } else {
        setCommentsCount(prev => prev + 1);
      }
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      const res = await axios.delete(`/api/comments/${commentId}`);
      setComments(prev => prev.filter(c => c.id !== commentId));
      if (typeof res.data.commentsCount === 'number') {
        setCommentsCount(res.data.commentsCount);
      } else {
        setCommentsCount(prev => Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  const handleUpdatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdateLoading(true);
    try {
      const res = await axios.patch(`/api/posts/${post.id}`, { content: editText });
      setContent(res.data.post.content);
      setEditText(res.data.post.content);
      setIsEditing(false);
      setShowMenu(false);
    } catch (err) {
      console.error('Failed to update post:', err);
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await axios.delete(`/api/posts/${post.id}`);
      onPostDeleted(post.id);
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  // Render bento-style multiple images nicely
  const renderImages = () => {
    const images = post.images || [];
    if (images.length === 0) return null;

    if (images.length === 1) {
      return (
        <div className="mt-4 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center">
          <img
            src={images[0]}
            alt="Post content"
            referrerPolicy="no-referrer"
            className="w-full max-h-[480px] object-cover hover:scale-[1.01] transition duration-300"
          />
        </div>
      );
    }

    if (images.length === 2) {
      return (
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
          <img src={images[0]} alt="Post grid 1" className="w-full h-72 object-cover hover:opacity-95 transition" />
          <img src={images[1]} alt="Post grid 2" className="w-full h-72 object-cover hover:opacity-95 transition" />
        </div>
      );
    }

    // 3 or more images: Bento style with larger primary image and smaller secondary ones
    return (
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
        <div className="col-span-2">
          <img src={images[0]} alt="Post grid primary" className="w-full h-80 object-cover" />
        </div>
        <div className="flex flex-col gap-2">
          <img src={images[1]} alt="Post grid sec 1" className="w-full h-[156px] object-cover" />
          <div className="relative h-[156px] w-full">
            <img src={images[2]} alt="Post grid sec 2" className="w-full h-full object-cover" />
            {images.length > 3 && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-sm font-bold">
                +{images.length - 3} More
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const isOwner = user && post.userId === user.id;

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      
      {/* Post Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={post.userAvatar}
            alt={post.username}
            referrerPolicy="no-referrer"
            onClick={() => onNavigateToProfile(post.userId)}
            className="h-10 w-10 rounded-full object-cover border border-slate-100 cursor-pointer hover:opacity-90 transition-opacity"
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-1">
              <span 
                onClick={() => onNavigateToProfile(post.userId)}
                className="text-xs font-bold text-slate-800 hover:text-emerald-600 transition cursor-pointer flex items-center gap-1.5"
              >
                <span>{post.username}</span>
                {post.isVerified && (
                  <Crown className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                )}
                {post.isAd && (
                  <span className="text-[8px] font-black uppercase px-1.5 py-0.5 bg-emerald-500 text-white rounded">Ad</span>
                )}
              </span>
              <Globe className="h-3 w-3 text-slate-400" />
            </div>
            <span className="text-[10px] text-slate-400 font-semibold leading-none">
              {new Date(post.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </span>
          </div>
        </div>

        {/* Post Options Menu */}
        {isOwner && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              aria-label="Post options"
              className="p-1 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition cursor-pointer"
            >
              <MoreHorizontal className="h-5 w-5" />
            </button>

            {showMenu && (
              <div className="absolute right-0 mt-1 w-36 bg-white border border-slate-100 rounded-xl shadow-lg py-1.5 z-10">
                <button
                  onClick={() => { setIsEditing(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  <Edit className="h-4 w-4" />
                  <span>Edit Post</span>
                </button>
                <button
                  onClick={handleDeletePost}
                  className="w-full flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete Post</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Post Content */}
      <div className="mt-4">
        {isEditing ? (
          <form onSubmit={handleUpdatePost} className="space-y-3">
            <textarea
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/30"
              rows={3}
            />
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => { setIsEditing(false); setEditText(content); }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateLoading}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {updateLoading ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">{content}</p>
        )}
      </div>

      {/* Image Gallery */}
      {renderImages()}

      {/* Stats and Action Bar */}
      {!post.isAd && (
      <div className="mt-5 flex items-center justify-between border-t border-b border-slate-50 py-3 text-slate-500 text-xs font-semibold">
        <button
          onClick={handleLike}
          className={`flex items-center gap-1.5 transition cursor-pointer hover:scale-105 active:scale-95 ${
            isLiked ? 'text-rose-500' : 'hover:text-slate-800'
          }`}
        >
          <Heart className={`h-4.5 w-4.5 ${isLiked ? 'fill-current' : ''}`} />
          <span>{likes.length} {likes.length === 1 ? 'Like' : 'Likes'}</span>
        </button>

        <button
          onClick={() => setShowComments(!showComments)}
          className={`flex items-center gap-1.5 transition hover:text-slate-800 cursor-pointer ${
            showComments ? 'text-emerald-600' : ''
          }`}
        >
          <MessageCircle className="h-4.5 w-4.5" />
          <span>{commentsCount > 0 ? `${commentsCount} ${commentsCount === 1 ? 'Comment' : 'Comments'}` : 'View Comments'}</span>
        </button>

        <button
          onClick={handleSave}
          className={`flex items-center gap-1.5 transition cursor-pointer hover:scale-105 active:scale-95 ${
            isSaved ? 'text-emerald-600' : 'hover:text-slate-800'
          }`}
        >
          <Bookmark className={`h-4.5 w-4.5 ${isSaved ? 'fill-current' : ''}`} />
          <span>{isSaved ? 'Saved' : 'Save'}</span>
        </button>
      </div>
      )}

      {/* Comments Drawer Expansion */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-4 space-y-4">
              
              {/* Comment input form */}
              <form onSubmit={handleAddComment} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Write a comment..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  className="flex-1 rounded-xl bg-slate-50 border border-slate-200 px-4 py-2 text-xs focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/10 transition-all text-slate-800"
                />
                <button
                  type="submit"
                  aria-label="Submit comment"
                  disabled={!newCommentText.trim()}
                  className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white disabled:opacity-40 transition-all cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>

              {/* Comments list log */}
              <div className="space-y-3 max-h-60 overflow-y-auto no-scrollbar pr-1">
                {commentsLoading ? (
                  <div className="flex justify-center py-4">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
                  </div>
                ) : comments.length === 0 ? (
                  <div className="text-center py-4 text-[11px] font-semibold text-slate-400">
                    No comments yet. Be the first to share your thoughts!
                  </div>
                ) : (
                  comments.map((comment) => {
                    const isCommentOwner = user && comment.userId === user.id;
                    const isPostCreator = user && post.userId === user.id;
                    return (
                      <div key={comment.id} className="flex items-start gap-2 group/comment">
                        <img
                          src={comment.userAvatar}
                          alt={comment.username}
                          referrerPolicy="no-referrer"
                          onClick={() => onNavigateToProfile(comment.userId)}
                          className="h-7 w-7 rounded-full object-cover border border-slate-100 shrink-0 cursor-pointer"
                        />
                        <div className="flex-1 bg-slate-50 rounded-2xl p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span 
                              onClick={() => onNavigateToProfile(comment.userId)}
                              className="font-bold text-slate-800 hover:text-emerald-600 transition cursor-pointer"
                            >
                              @{comment.username}
                            </span>
                            
                            {/* Deletion logic authorization check */}
                            {(isCommentOwner || isPostCreator) && (
                              <button
                                onClick={() => handleDeleteComment(comment.id)}
                                className="opacity-0 group-hover/comment:opacity-100 p-0.5 rounded text-slate-400 hover:text-rose-500 transition-opacity cursor-pointer"
                                title="Delete Comment"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="text-slate-700 mt-1 leading-relaxed whitespace-pre-wrap">{comment.content}</p>
                          <span className="text-[9px] text-slate-400 mt-1 block">
                            {new Date(comment.createdAt).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </article>
  );
};

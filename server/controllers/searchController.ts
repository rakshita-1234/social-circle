import { Response } from 'express';
import { localDb } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

export const globalSearch = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const query = (req.query.q || '').toString().trim().toLowerCase();
    const tagQuery = query.replace(/^#+/, '');
    
    if (!query) {
      return res.status(200).json({
        users: [],
        posts: [],
        hashtags: [],
        stories: [],
        reels: [],
        groups: [],
        events: [],
        marketplace: [],
        creators: []
      });
    }

    // 1. Search Users (username or display name)
    const users = localDb.users.filter(u => 
      u.username.toLowerCase().includes(tagQuery) || 
      u.name.toLowerCase().includes(tagQuery)
    ).map(u => ({
      id: u.id,
      username: u.username,
      name: u.name,
      avatarUrl: u.avatarUrl,
      bio: u.bio,
      accountType: u.accountType || 'personal',
      isVerified: !!u.isVerified,
      followersCount: u.followers?.length || 0,
      followingCount: u.following?.length || 0
    }));

    // 2. Search Posts (content matching query)
    const posts = localDb.posts.filter(p => 
      p.content.toLowerCase().includes(query)
    );

    // 3. Search Hashtags (matching text, ignoring leading #)
    const hashtags = localDb.hashtags.filter(h => 
      h.name.toLowerCase().includes(tagQuery)
    ).sort((a, b) => b.count - a.count);

    // 4. Search Stories (matching by user's name or username)
    const stories = (localDb.stories || []).filter(s =>
      s.username?.toLowerCase().includes(query)
    );

    // 5. Search Reels (caption matching query)
    const reels = (localDb.reels || []).filter(r =>
      r.caption?.toLowerCase().includes(query)
    );

    // 6. Search Groups (name or description matching query)
    const groups = (localDb.groups || []).filter(g =>
      g.name?.toLowerCase().includes(query) ||
      g.description?.toLowerCase().includes(query)
    );

    // 7. Search Events (title or description matching query)
    const events = (localDb.events || []).filter(e =>
      e.title?.toLowerCase().includes(query) ||
      e.description?.toLowerCase().includes(query)
    );

    // 8. Search Marketplace Products (title or description matching query)
    const marketplace = (localDb.marketplaceProducts || []).filter(p =>
      p.title?.toLowerCase().includes(query) ||
      p.description?.toLowerCase().includes(query)
    );

    // 9. Search Creators
    const creators = users.filter(u => u.accountType === 'creator');

    return res.status(200).json({
      users,
      posts,
      hashtags,
      stories,
      reels,
      groups,
      events,
      marketplace,
      creators
    });
  } catch (err) {
    console.error('Global search error:', err);
    return res.status(500).json({ error: 'Internal server error performing search.' });
  }
};

export const getExploreData = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    
    // 1. Trending Posts: sorted by likes count descending
    const trendingPosts = [...localDb.posts];
    trendingPosts.sort((a, b) => {
      const aLikes = a.likes?.length || 0;
      const bLikes = b.likes?.length || 0;
      return bLikes - aLikes;
    });

    // 2. Popular Users: sorted by followers count descending
    const popularUsers = [...localDb.users];
    popularUsers.sort((a, b) => {
      const aFollowers = a.followers?.length || 0;
      const bFollowers = b.followers?.length || 0;
      return bFollowers - aFollowers;
    });

    // 3. Suggested Accounts: users that the current user is not following yet (excluding self)
    const following = user ? (user.following || []) : [];
    const suggestedUsers = localDb.users.filter(u => 
      user && u.id !== user.id && !following.includes(u.id)
    ).slice(0, 5);

    // 4. Trending Hashtags: sorted by usage count descending
    const trendingHashtags = [...localDb.hashtags];
    trendingHashtags.sort((a, b) => b.count - a.count);

    return res.status(200).json({
      trendingPosts: trendingPosts.slice(0, 20),
      popularUsers: popularUsers.slice(0, 5).map(u => ({
        id: u.id,
        username: u.username,
        name: u.name,
        avatarUrl: u.avatarUrl,
        followersCount: u.followers?.length || 0
      })),
      suggestedUsers: suggestedUsers.map(u => ({
        id: u.id,
        username: u.username,
        name: u.name,
        avatarUrl: u.avatarUrl,
        followersCount: u.followers?.length || 0
      })),
      trendingHashtags: trendingHashtags.slice(0, 10)
    });
  } catch (err) {
    console.error('Explore data error:', err);
    return res.status(500).json({ error: 'Internal server error fetching explore data.' });
  }
};

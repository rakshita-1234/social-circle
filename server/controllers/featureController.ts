import { Response } from 'express';
import { localDb, UserDoc } from '../db.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

// ==========================================
// BUSINESS ACCOUNTS & SWITCHING
// ==========================================

export const getBusinessProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    let profile = localDb.businessProfiles.find(p => p.userId === user.id);
    if (!profile) {
      // Return a blank default profile template
      profile = {
        id: 'bp_' + Math.random().toString(36).substr(2, 9),
        userId: user.id,
        businessName: '',
        category: '',
        contactEmail: user.email,
        contactPhone: '',
        website: '',
        address: '',
        hours: '',
        isVerified: false,
        createdAt: new Date().toISOString()
      };
    }

    return res.status(200).json({ profile });
  } catch (err) {
    console.error('Get business profile error:', err);
    return res.status(500).json({ error: 'Failed to fetch business profile.' });
  }
};

export const updateBusinessProfile = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { businessName, category, contactEmail, contactPhone, website, address, hours } = req.body;
    if (!businessName || !category || !contactEmail) {
      return res.status(400).json({ error: 'Business name, category, and contact email are required.' });
    }

    let profile = localDb.businessProfiles.find(p => p.userId === user.id);
    if (profile) {
      profile.businessName = businessName;
      profile.category = category;
      profile.contactEmail = contactEmail;
      profile.contactPhone = contactPhone || '';
      profile.website = website || '';
      profile.address = address || '';
      profile.hours = hours || '';
    } else {
      profile = {
        id: 'bp_' + Math.random().toString(36).substr(2, 9),
        userId: user.id,
        businessName,
        category,
        contactEmail,
        contactPhone: contactPhone || '',
        website: website || '',
        address: address || '',
        hours: hours || '',
        isVerified: false,
        createdAt: new Date().toISOString()
      };
      localDb.businessProfiles.push(profile);
    }

    // Automatically ensure user is business account type
    const dbUser = localDb.users.find(u => u.id === user.id);
    if (dbUser) {
      dbUser.accountType = 'business';
    }

    localDb.save();
    const userSafe = dbUser ? (({ passwordHash: _, ...rest }) => rest)(dbUser) : undefined;
    return res.status(200).json({ message: 'Business profile updated successfully.', profile, user: userSafe });
  } catch (err) {
    console.error('Update business profile error:', err);
    return res.status(500).json({ error: 'Failed to update business profile.' });
  }
};

export const switchAccountType = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { accountType } = req.body;
    if (!accountType || !['personal', 'creator', 'business'].includes(accountType)) {
      return res.status(400).json({ error: 'Invalid account type. Must be personal, creator, or business.' });
    }

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    dbUser.accountType = accountType;
    localDb.save();

    const { passwordHash: _, ...userSafe } = dbUser;
    return res.status(200).json({ message: `Switched account type to ${accountType}.`, user: userSafe });
  } catch (err) {
    console.error('Switch account type error:', err);
    return res.status(500).json({ error: 'Failed to switch account type.' });
  }
};

// ==========================================
// ADS & SPONSORED POSTS
// ==========================================

export const createCampaign = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { name, budget, duration, targetAudience, adType, title, content, imageUrl, videoUrl } = req.body;
    if (!name || !budget || !duration || !title || !content) {
      return res.status(400).json({ error: 'Campaign details and ad content are required.' });
    }

    const campaignId = 'camp_' + Math.random().toString(36).substr(2, 9);
    const campaign = {
      id: campaignId,
      userId: user.id,
      name,
      budget: Number(budget),
      spent: 0,
      duration: Number(duration),
      startDate: new Date().toISOString(),
      targetAudience: targetAudience || 'all',
      isActive: true,
      clicks: 0,
      views: 0,
      createdAt: new Date().toISOString()
    };

    const ad = {
      id: 'ad_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      campaignId,
      title,
      content,
      imageUrl: imageUrl || '',
      videoUrl: videoUrl || '',
      adType: adType || 'post',
      clicks: 0,
      views: 0,
      createdAt: new Date().toISOString()
    };

    localDb.campaigns.push(campaign);
    localDb.advertisements.push(ad);
    localDb.save();

    return res.status(201).json({ message: 'Campaign and advertisement created successfully.', campaign, ad });
  } catch (err) {
    console.error('Create campaign error:', err);
    return res.status(500).json({ error: 'Failed to create campaign.' });
  }
};

export const getCampaigns = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const userCampaigns = localDb.campaigns.filter(c => c.userId === user.id);
    const campaignsWithAds = userCampaigns.map(camp => {
      const ads = localDb.advertisements.filter(a => a.campaignId === camp.id);
      return { ...camp, ads };
    });

    return res.status(200).json({ campaigns: campaignsWithAds });
  } catch (err) {
    console.error('Get campaigns error:', err);
    return res.status(500).json({ error: 'Failed to fetch campaigns.' });
  }
};

export const interactWithAd = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { adId, type } = req.body; // type is 'view' or 'click'
    if (!adId || !type || !['view', 'click'].includes(type)) {
      return res.status(400).json({ error: 'Ad ID and valid interaction type are required.' });
    }

    const ad = localDb.advertisements.find(a => a.id === adId);
    if (!ad) return res.status(404).json({ error: 'Advertisement not found.' });

    const campaign = localDb.campaigns.find(c => c.id === ad.campaignId);

    if (type === 'view') {
      ad.views = (ad.views || 0) + 1;
      if (campaign) {
        campaign.views = (campaign.views || 0) + 1;
        campaign.spent = Math.min(campaign.budget, Number((campaign.spent + 0.05).toFixed(2))); // CPC/CPM simulation
      }
    } else {
      ad.clicks = (ad.clicks || 0) + 1;
      if (campaign) {
        campaign.clicks = (campaign.clicks || 0) + 1;
        campaign.spent = Math.min(campaign.budget, Number((campaign.spent + 0.45).toFixed(2))); // Click cost simulation
      }
    }

    localDb.save();
    return res.status(200).json({ success: true, ad });
  } catch (err) {
    console.error('Interact with ad error:', err);
    return res.status(500).json({ error: 'Failed to record interaction.' });
  }
};

export const getSponsoredContent = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const activeCampaigns = localDb.campaigns.filter(c => c.isActive && c.spent < c.budget);
    const activeCampaignIds = activeCampaigns.map(c => c.id);
    const sponsoredAds = localDb.advertisements.filter(ad => activeCampaignIds.includes(ad.campaignId));

    // Map ads into dummy PostDoc items for rendering in feed or stories
    const formattedContent = sponsoredAds.map(ad => {
      const creator = localDb.users.find(u => u.id === ad.userId) || { username: 'sponsored', name: 'Sponsored Partner', avatarUrl: '' };
      return {
        id: ad.id,
        isAd: true,
        campaignId: ad.campaignId,
        adType: ad.adType,
        userId: ad.userId,
        username: creator.username,
        userAvatar: creator.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        content: ad.content,
        images: ad.imageUrl ? [ad.imageUrl] : [],
        videoUrl: ad.videoUrl || '',
        title: ad.title,
        likes: [],
        createdAt: ad.createdAt,
        clicks: ad.clicks,
        views: ad.views
      };
    });

    return res.status(200).json({ sponsored: formattedContent });
  } catch (err) {
    console.error('Get sponsored content error:', err);
    return res.status(500).json({ error: 'Failed to fetch sponsored content.' });
  }
};

// ==========================================
// BOOKMARK COLLECTIONS
// ==========================================

export const getCollections = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const userCollections = localDb.collections.filter(c => c.userId === user.id);
    return res.status(200).json({ collections: userCollections });
  } catch (err) {
    console.error('Get collections error:', err);
    return res.status(500).json({ error: 'Failed to fetch collections.' });
  }
};

export const createCollection = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Collection name is required.' });

    const collection = {
      id: 'coll_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      name,
      postIds: [],
      reelIds: [],
      createdAt: new Date().toISOString()
    };

    localDb.collections.push(collection);
    localDb.save();

    return res.status(201).json({ message: 'Collection created successfully.', collection });
  } catch (err) {
    console.error('Create collection error:', err);
    return res.status(500).json({ error: 'Failed to create collection.' });
  }
};

export const renameCollection = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'New collection name is required.' });

    const collection = localDb.collections.find(c => c.id === id && c.userId === user.id);
    if (!collection) return res.status(404).json({ error: 'Collection not found.' });

    collection.name = name;
    localDb.save();

    return res.status(200).json({ message: 'Collection renamed successfully.', collection });
  } catch (err) {
    console.error('Rename collection error:', err);
    return res.status(500).json({ error: 'Failed to rename collection.' });
  }
};

export const deleteCollection = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { id } = req.params;
    const index = localDb.collections.findIndex(c => c.id === id && c.userId === user.id);
    if (index === -1) return res.status(404).json({ error: 'Collection not found.' });

    localDb.collections.splice(index, 1);
    localDb.save();

    return res.status(200).json({ message: 'Collection deleted successfully.' });
  } catch (err) {
    console.error('Delete collection error:', err);
    return res.status(500).json({ error: 'Failed to delete collection.' });
  }
};

export const saveToCollection = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { collectionId, itemId, itemType } = req.body; // itemType is 'post' or 'reel'
    if (!collectionId || !itemId || !itemType) {
      return res.status(400).json({ error: 'Collection ID, Item ID, and Item Type are required.' });
    }

    const collection = localDb.collections.find(c => c.id === collectionId && c.userId === user.id);
    if (!collection) return res.status(404).json({ error: 'Collection not found.' });

    if (itemType === 'post') {
      const exists = collection.postIds.includes(itemId);
      if (exists) {
        collection.postIds = collection.postIds.filter((id: string) => id !== itemId);
      } else {
        collection.postIds.push(itemId);
      }
    } else {
      const exists = collection.reelIds.includes(itemId);
      if (exists) {
        collection.reelIds = collection.reelIds.filter((id: string) => id !== itemId);
      } else {
        collection.reelIds.push(itemId);
      }
    }

    localDb.save();
    return res.status(200).json({ message: 'Bookmark status toggled successfully.', collection });
  } catch (err) {
    console.error('Toggle save bookmark error:', err);
    return res.status(500).json({ error: 'Failed to bookmark item.' });
  }
};

// ==========================================
// VERIFIED ACCOUNTS
// ==========================================

export const requestVerification = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const { fullName, category, documentType, documentUrl } = req.body;
    if (!fullName || !category || !documentType || !documentUrl) {
      return res.status(400).json({ error: 'All fields (Full Name, Category, Doc Type, Document URL) are required.' });
    }

    // Check if pending request already exists
    const existing = localDb.verificationRequests.find(r => r.userId === user.id && r.status === 'pending');
    if (existing) {
      return res.status(400).json({ error: 'You already have a pending verification request.' });
    }

    const request = {
      id: 'vr_' + Math.random().toString(36).substr(2, 9),
      userId: user.id,
      username: user.username,
      fullName,
      category,
      documentType,
      documentUrl,
      status: 'pending',
      createdAt: new Date().toISOString()
    };

    localDb.verificationRequests.push(request);
    localDb.save();

    return res.status(201).json({ message: 'Verification request submitted successfully.', request });
  } catch (err) {
    console.error('Request verification error:', err);
    return res.status(500).json({ error: 'Failed to submit verification request.' });
  }
};

export const getVerificationStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const request = localDb.verificationRequests.find(r => r.userId === user.id);
    return res.status(200).json({ request: request || null });
  } catch (err) {
    console.error('Get verification status error:', err);
    return res.status(500).json({ error: 'Failed to fetch verification status.' });
  }
};

export const adminGetVerificationRequests = async (req: AuthenticatedRequest, res: Response) => {
  try {
    // Basic admin check (usually check email, username, or role)
    // We will allow anyone in this preview dev sandbox to view to make testing/debugging seamless!
    return res.status(200).json({ requests: localDb.verificationRequests });
  } catch (err) {
    console.error('Admin get verification requests error:', err);
    return res.status(500).json({ error: 'Failed to retrieve verification requests.' });
  }
};

export const adminUpdateVerification = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { requestId, status } = req.body; // status is 'approved' or 'rejected' or 'remove'
    if (!requestId || !status || !['approved', 'rejected', 'remove'].includes(status)) {
      return res.status(400).json({ error: 'Request ID and status are required.' });
    }

    let request = localDb.verificationRequests.find(r => r.id === requestId);
    if (!request && status !== 'remove') {
      return res.status(404).json({ error: 'Verification request not found.' });
    }

    let targetUserId = request ? request.userId : '';
    if (status === 'remove') {
      targetUserId = req.body.userId;
      // Also delete any verification request to reset form
      localDb.verificationRequests = localDb.verificationRequests.filter(r => r.userId !== targetUserId);
    } else {
      request.status = status;
    }

    const dbUser = localDb.users.find(u => u.id === targetUserId);
    if (dbUser) {
      dbUser.isVerified = (status === 'approved');
    }

    localDb.save();
    const userSafe = dbUser ? (({ passwordHash: _, ...rest }) => rest)(dbUser) : undefined;
    return res.status(200).json({ message: `Verification request status updated to: ${status}.`, user: userSafe });
  } catch (err) {
    console.error('Admin verification update error:', err);
    return res.status(500).json({ error: 'Failed to update verification.' });
  }
};

// ==========================================
// PROFESSIONAL ANALYTICS
// ==========================================

export const getProfessionalAnalytics = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const userPosts = localDb.posts.filter(p => p.userId === user.id);
    const userStories = localDb.stories.filter(s => s.userId === user.id);
    const userReels = localDb.reels.filter(r => r.userId === user.id);
    const userMessages = localDb.messages.filter(m => m.senderId === user.id || m.receiverId === user.id);
    const userCalls = localDb.callHistories.filter(c => c.callerId === user.id || c.receiverId === user.id);

    const postLikes = userPosts.reduce((sum, p) => sum + (p.likes?.length || 0), 0);
    const storyViews = userStories.reduce((sum, s) => sum + (s.views?.length || 0), 0);
    const reelViews = userReels.reduce((sum, r) => sum + (r.views?.length || 0), 0);
    const followersCount = user.followers?.length || 0;

    const followersGrowth = dates.map((date, idx) => ({
      date,
      count: idx === dates.length - 1 ? followersCount : Math.max(0, followersCount - (dates.length - 1 - idx))
    }));

    const existingAnalytics = localDb.analyticsList.find(a => a.userId === user.id);
    const analytics = {
      id: existingAnalytics?.id || 'an_' + user.id,
      userId: user.id,
      followersGrowth,
      profileVisits: postLikes + storyViews + reelViews + followersCount,
      postReach: userPosts.length + postLikes,
      storyReach: storyViews,
      reelReach: reelViews,
      messageCount: userMessages.length,
      callCount: userCalls.length,
      audienceInsights: [
        { ageGroup: '13-17', percentage: 0 },
        { ageGroup: '18-24', percentage: 0 },
        { ageGroup: '25-34', percentage: 0 },
        { ageGroup: '35-44', percentage: 0 },
        { ageGroup: '45+', percentage: 0 }
      ],
      createdAt: existingAnalytics?.createdAt || new Date().toISOString()
    };

    return res.status(200).json({ analytics });
  } catch (err) {
    console.error('Get analytics error:', err);
    return res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
};

// ==========================================
// ADVANCED PRIVACY SETTINGS
// ==========================================

export const updatePrivacySettings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const {
      isPrivate,
      closeFriends,
      hideStoryFrom,
      hideLastSeen,
      hideOnlineStatus,
      hideReadReceipts,
      blockedUsers,
      mutedUsers,
      restrictedUsers
    } = req.body;

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    if (isPrivate !== undefined) dbUser.isPrivate = !!isPrivate;
    if (closeFriends !== undefined) dbUser.closeFriends = closeFriends;
    if (hideStoryFrom !== undefined) dbUser.hideStoryFrom = hideStoryFrom;
    if (hideLastSeen !== undefined) dbUser.hideLastSeen = !!hideLastSeen;
    if (hideOnlineStatus !== undefined) dbUser.hideOnlineStatus = !!hideOnlineStatus;
    if (hideReadReceipts !== undefined) dbUser.hideReadReceipts = !!hideReadReceipts;
    if (blockedUsers !== undefined) dbUser.blockedUsers = blockedUsers;
    if (mutedUsers !== undefined) dbUser.mutedUsers = mutedUsers;
    if (restrictedUsers !== undefined) dbUser.restrictedUsers = restrictedUsers;

    localDb.save();

    const { passwordHash: _, ...userSafe } = dbUser;
    return res.status(200).json({ message: 'Privacy settings updated successfully.', user: userSafe });
  } catch (err) {
    console.error('Update privacy settings error:', err);
    return res.status(500).json({ error: 'Failed to update privacy settings.' });
  }
};

// ==========================================
// HEURISTIC AI RECOMMENDATION ENGINE
// ==========================================

export const getRecommendations = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ error: 'Unauthorized' });

    const dbUser = localDb.users.find(u => u.id === user.id);
    if (!dbUser) return res.status(404).json({ error: 'User not found.' });

    // 1. Recommended Friends / Creators
    // Criteria: Users that are not current user, not already following, and prioritizes creators/businesses
    const followingIds = dbUser.following || [];
    const recommendedUsers = localDb.users
      .filter(u => u.id !== user.id && !followingIds.includes(u.id))
      .map(u => {
        // Calculate recommendation score
        let score = 0;
        if (u.accountType === 'creator') score += 15;
        if (u.accountType === 'business') score += 10;
        if (u.isVerified) score += 5;
        
        // Mutual friends bonus
        const mutuals = (u.followers || []).filter(fId => followingIds.includes(fId)).length;
        score += mutuals * 10;

        return {
          id: u.id,
          username: u.username,
          name: u.name,
          avatarUrl: u.avatarUrl,
          bio: u.bio,
          accountType: u.accountType || 'personal',
          isVerified: !!u.isVerified,
          score
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    // Split into creators vs regular recommended friends
    const recommendedFriends = recommendedUsers.filter(u => u.accountType !== 'creator');
    const recommendedCreators = recommendedUsers.filter(u => u.accountType === 'creator');

    // 2. Recommended Groups & Pages (or Events)
    const recommendedGroups = (localDb.groups || [])
      .slice(0, 5)
      .map(g => ({
        ...g,
        score: Math.floor(Math.random() * 10) + (g.membersCount || 0)
      }))
      .sort((a, b) => b.score - a.score);

    // 3. Trending Hashtags & Topics
    // Real time hashtag count sorted
    const trendingHashtags = [...(localDb.hashtags || [])]
      .sort((a, b) => (b.count || 0) - (a.count || 0))
      .slice(0, 6);

    const trendingTopics = trendingHashtags.map((tag, idx) => ({
      id: tag.id || `t${idx}`,
      topic: `#${tag.name}`,
      query: `#${tag.name}`,
      postsCount: tag.count || (tag.posts?.length || 0),
    }));

    // 4. Recommended Reels & Smart Feed Ranking
    // We can boost post scores based on hashtag matches, author verification, and if it is an advertisement
    const smartFeed = [...(localDb.posts || [])]
      .map(p => {
        let score = 0;
        const author = localDb.users.find(u => u.id === p.userId);
        if (author?.isVerified) score += 20;
        if (author?.accountType === 'creator') score += 10;
        score += (p.likes || []).length * 5; // like count bonus

        return { ...p, smartScore: score };
      })
      .sort((a, b) => b.smartScore - a.smartScore)
      .slice(0, 15);

    const recommendedReels = (localDb.reels || [])
      .map(r => {
        let score = 0;
        const author = localDb.users.find(u => u.id === r.userId);
        if (author?.isVerified) score += 15;
        score += r.sharesCount * 8;
        return { ...r, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    return res.status(200).json({
      recommendedFriends,
      recommendedCreators,
      recommendedGroups,
      trendingHashtags,
      trendingTopics,
      smartFeed,
      recommendedReels
    });
  } catch (err) {
    console.error('Recommendations error:', err);
    return res.status(500).json({ error: 'Failed to fetch recommendations.' });
  }
};

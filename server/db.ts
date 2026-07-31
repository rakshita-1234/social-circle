import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import User from './models/User';
import Post from './models/Post';
import Comment from './models/Comment';
import SavedPost from './models/SavedPost';
import Story from './models/Story';
import Message from './models/Message';
import Notification from './models/Notification';
import Hashtag from './models/Hashtag';
import Conversation from './models/Conversation';
import Reel from './models/Reel';
import SavedReel from './models/SavedReel';
import CallHistory from './models/CallHistory';
import CallSession from './models/CallSession';
import Group from './models/Group';
import Event from './models/Event';
import MarketplaceProduct from './models/MarketplaceProduct';
import LiveStream from './models/LiveStream';
import LiveMessage from './models/LiveMessage';
import AudioRoom from './models/AudioRoom';
import RoomParticipant from './models/RoomParticipant';
import CreatorProfile from './models/CreatorProfile';
import Subscription from './models/Subscription';
import Donation from './models/Donation';
import BusinessProfile from './models/BusinessProfile';
import Campaign from './models/Campaign';
import Advertisement from './models/Advertisement';
import Collection from './models/Collection';
import Analytics from './models/Analytics';
import VerificationRequest from './models/VerificationRequest';

// Dynamic database router that handles MongoDB Atlas connection with graceful local JSON-file fallback.
const DB_FILE = path.join(process.cwd(), 'db.json');

// Interface definition for our database entities
export interface UserDoc {
  id: string;
  username: string;
  name: string;
  email: string;
  passwordHash: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  website?: string;
  location?: string;
  isPrivate?: boolean;
  theme?: string;
  notificationsEnabled?: boolean;
  followers: string[]; // array of userIds
  following: string[]; // array of userIds
  createdAt: string;
  resetPasswordTokenHash?: string;
  resetPasswordExpires?: string;
  accountType?: 'personal' | 'creator' | 'business';
  isVerified?: boolean;
  closeFriends?: string[];
  hideStoryFrom?: string[];
  hideLastSeen?: boolean;
  hideOnlineStatus?: boolean;
  hideReadReceipts?: boolean;
  blockedUsers?: string[];
  mutedUsers?: string[];
  restrictedUsers?: string[];
}

export interface PostDoc {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  images: string[]; // Array of base64/URLs
  likes: string[]; // array of userIds
  createdAt: string;
}

export interface CommentDoc {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface StoryDoc {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: string; // Expires in 24 hours
  views?: string[]; // array of userIds who saw this story
}

export interface MessageDoc {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  imageUrl?: string;
  isSeen: boolean;
  isEdited?: boolean;
  isDeleted?: boolean;
  createdAt: string;
}

export interface ConversationDoc {
  id: string;
  participants: string[];
  lastMessageId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDoc {
  id: string;
  receiverId: string;
  senderId: string;
  senderUsername: string;
  senderAvatar: string;
  type: 'like' | 'comment' | 'follow' | 'mention';
  postId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface SavedPostDoc {
  id: string;
  userId: string;
  postId: string;
  createdAt: string;
}

export interface ReelCommentDoc {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface ReelDoc {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  thumbnailUrl?: string;
  caption: string;
  likes: string[]; // array of userIds
  comments: ReelCommentDoc[];
  sharesCount: number;
  views: string[]; // array of userIds
  createdAt: string;
}

export interface SavedReelDoc {
  id: string;
  userId: string;
  reelId: string;
  createdAt: string;
}

export interface CallHistoryDoc {
  id: string;
  callerId: string;
  receiverId: string;
  duration: number; // in seconds
  type: 'video' | 'voice';
  status: 'completed' | 'missed' | 'rejected' | 'no-answer';
  createdAt: string;
}

export interface CallSessionDoc {
  id: string;
  type: 'video' | 'voice';
  isGroup: boolean;
  hostId: string;
  participants: string[]; // array of userIds
  activeSpeakers: string[]; // array of userIds
  raisedHands: string[]; // array of userIds
  createdAt: string;
}

export interface HashtagDoc {
  id: string;
  name: string;
  count: number;
  posts: string[];
  createdAt: string;
}

class LocalDB {
  users: UserDoc[] = [];
  posts: PostDoc[] = [];
  comments: CommentDoc[] = [];
  stories: StoryDoc[] = [];
  messages: MessageDoc[] = [];
  notifications: NotificationDoc[] = [];
  savedPosts: SavedPostDoc[] = [];
  hashtags: HashtagDoc[] = [];
  conversations: ConversationDoc[] = [];
  reels: ReelDoc[] = [];
  savedReels: SavedReelDoc[] = [];
  callHistories: CallHistoryDoc[] = [];
  callSessions: CallSessionDoc[] = [];
  groups: any[] = [];
  events: any[] = [];
  marketplaceProducts: any[] = [];
  liveStreams: any[] = [];
  liveMessages: any[] = [];
  audioRooms: any[] = [];
  roomParticipants: any[] = [];
  creatorProfiles: any[] = [];
  subscriptions: any[] = [];
  donations: any[] = [];
  businessProfiles: any[] = [];
  campaigns: any[] = [];
  advertisements: any[] = [];
  collections: any[] = [];
  analyticsList: any[] = [];
  verificationRequests: any[] = [];

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const data = JSON.parse(raw);
        this.users = data.users || [];
        this.posts = data.posts || [];
        this.comments = data.comments || [];
        this.stories = data.stories || [];
        this.messages = data.messages || [];
        this.notifications = data.notifications || [];
        this.savedPosts = data.savedPosts || [];
        this.hashtags = data.hashtags || [];
        this.conversations = data.conversations || [];
        this.reels = data.reels || [];
        this.savedReels = data.savedReels || [];
        this.callHistories = data.callHistories || [];
        this.callSessions = data.callSessions || [];
        this.groups = data.groups || [];
        this.events = data.events || [];
        this.marketplaceProducts = data.marketplaceProducts || [];
        this.liveStreams = data.liveStreams || [];
        this.liveMessages = data.liveMessages || [];
        this.audioRooms = data.audioRooms || [];
        this.roomParticipants = data.roomParticipants || [];
        this.creatorProfiles = data.creatorProfiles || [];
        this.subscriptions = data.subscriptions || [];
        this.donations = data.donations || [];
        this.businessProfiles = data.businessProfiles || [];
        this.campaigns = data.campaigns || [];
        this.advertisements = data.advertisements || [];
        this.collections = data.collections || [];
        this.analyticsList = data.analyticsList || [];
        this.verificationRequests = data.verificationRequests || [];
      } else {
        this.saveLocalOnly();
      }
    } catch (e) {
      console.error("Failed to load local DB, starting fresh:", e);
    }
  }

  save() {
    this.saveLocalOnly();
    if (isConnectedToMongo) {
      this.syncToMongo().catch(err => {
        console.error("Failed to sync localDb changes to MongoDB:", err);
      });
    }
  }

  private saveLocalOnly() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify({
        users: this.users,
        posts: this.posts,
        comments: this.comments,
        stories: this.stories,
        messages: this.messages,
        notifications: this.notifications,
        savedPosts: this.savedPosts,
        hashtags: this.hashtags,
        conversations: this.conversations,
        reels: this.reels,
        savedReels: this.savedReels,
        callHistories: this.callHistories,
        callSessions: this.callSessions,
        groups: this.groups,
        events: this.events,
        marketplaceProducts: this.marketplaceProducts,
        liveStreams: this.liveStreams,
        liveMessages: this.liveMessages,
        audioRooms: this.audioRooms,
        roomParticipants: this.roomParticipants,
        creatorProfiles: this.creatorProfiles,
        subscriptions: this.subscriptions,
        donations: this.donations,
        businessProfiles: this.businessProfiles,
        campaigns: this.campaigns,
        advertisements: this.advertisements,
        collections: this.collections,
        analyticsList: this.analyticsList,
        verificationRequests: this.verificationRequests
      }, null, 2));
    } catch (e) {
      console.error("Failed to save local DB:", e);
    }
  }

  async syncToMongo() {
    const syncCollection = async (model: any, docs: any[]) => {
      if (!docs || docs.length === 0) return;
      const operations = docs.map(doc => {
        const { _id, ...fields } = doc;
        return {
          updateOne: {
            filter: { id: doc.id },
            update: { $set: fields },
            upsert: true
          }
        };
      });
      await model.bulkWrite(operations);
    };

    try {
      await Promise.all([
        syncCollection(User, this.users),
        syncCollection(Post, this.posts),
        syncCollection(Comment, this.comments),
        syncCollection(SavedPost, this.savedPosts),
        syncCollection(Story, this.stories),
        syncCollection(Message, this.messages),
        syncCollection(Notification, this.notifications),
        syncCollection(Hashtag, this.hashtags),
        syncCollection(Conversation, this.conversations),
        syncCollection(Reel, this.reels),
        syncCollection(SavedReel, this.savedReels),
        syncCollection(CallHistory, this.callHistories),
        syncCollection(CallSession, this.callSessions),
        syncCollection(Group, this.groups),
        syncCollection(Event, this.events),
        syncCollection(MarketplaceProduct, this.marketplaceProducts),
        syncCollection(LiveStream, this.liveStreams),
        syncCollection(LiveMessage, this.liveMessages),
        syncCollection(AudioRoom, this.audioRooms),
        syncCollection(RoomParticipant, this.roomParticipants),
        syncCollection(CreatorProfile, this.creatorProfiles),
        syncCollection(Subscription, this.subscriptions),
        syncCollection(Donation, this.donations),
        syncCollection(BusinessProfile, this.businessProfiles),
        syncCollection(Campaign, this.campaigns),
        syncCollection(Advertisement, this.advertisements),
        syncCollection(Collection, this.collections),
        syncCollection(Analytics, this.analyticsList),
        syncCollection(VerificationRequest, this.verificationRequests)
      ]);
    } catch (err) {
      console.error("Error during syncToMongo:", err);
    }
  }

  async loadFromMongo() {
    try {
      const [
        dbUsers, 
        dbPosts, 
        dbComments, 
        dbSavedPosts, 
        dbStories, 
        dbMessages, 
        dbNotifications, 
        dbHashtags, 
        dbConversations,
        dbReels,
        dbSavedReels,
        dbCallHistories,
        dbCallSessions,
        dbGroups,
        dbEvents,
        dbMarketplaceProducts,
        dbLiveStreams,
        dbLiveMessages,
        dbAudioRooms,
        dbRoomParticipants,
        dbCreatorProfiles,
        dbSubscriptions,
        dbDonations,
        dbBusinessProfiles,
        dbCampaigns,
        dbAdvertisements,
        dbCollections,
        dbAnalyticsList,
        dbVerificationRequests
      ] = await Promise.all([
        User.find().lean(),
        Post.find().lean(),
        Comment.find().lean(),
        SavedPost.find().lean(),
        Story.find().lean(),
        Message.find().lean(),
        Notification.find().lean(),
        Hashtag.find().lean(),
        Conversation.find().lean(),
        Reel.find().lean(),
        SavedReel.find().lean(),
        CallHistory.find().lean(),
        CallSession.find().lean(),
        Group.find().lean(),
        Event.find().lean(),
        MarketplaceProduct.find().lean(),
        LiveStream.find().lean(),
        LiveMessage.find().lean(),
        AudioRoom.find().lean(),
        RoomParticipant.find().lean(),
        CreatorProfile.find().lean(),
        Subscription.find().lean(),
        Donation.find().lean(),
        BusinessProfile.find().lean(),
        Campaign.find().lean(),
        Advertisement.find().lean(),
        Collection.find().lean(),
        Analytics.find().lean(),
        VerificationRequest.find().lean()
      ]);

      if (dbUsers.length > 0) this.users = dbUsers.map((u: any) => ({ ...u, id: u.id || u._id.toString(), _id: undefined }));
      if (dbPosts.length > 0) this.posts = dbPosts.map((p: any) => ({ ...p, id: p.id || p._id.toString(), _id: undefined }));
      if (dbComments.length > 0) this.comments = dbComments.map((c: any) => ({ ...c, id: c.id || c._id.toString(), _id: undefined }));
      if (dbSavedPosts.length > 0) this.savedPosts = dbSavedPosts.map((s: any) => ({ ...s, id: s.id || s._id.toString(), _id: undefined }));
      if (dbStories.length > 0) this.stories = dbStories.map((s: any) => ({ ...s, id: s.id || s._id.toString(), _id: undefined }));
      if (dbMessages.length > 0) this.messages = dbMessages.map((m: any) => ({ ...m, id: m.id || m._id.toString(), _id: undefined }));
      if (dbNotifications.length > 0) this.notifications = dbNotifications.map((n: any) => ({ ...n, id: n.id || n._id.toString(), _id: undefined }));
      if (dbHashtags && dbHashtags.length > 0) this.hashtags = dbHashtags.map((h: any) => ({ ...h, id: h.id || h._id.toString(), _id: undefined }));
      if (dbConversations && dbConversations.length > 0) this.conversations = dbConversations.map((c: any) => ({ ...c, id: c.id || c._id.toString(), _id: undefined }));
      if (dbReels && dbReels.length > 0) this.reels = dbReels.map((r: any) => ({ ...r, id: r.id || r._id.toString(), _id: undefined }));
      if (dbSavedReels && dbSavedReels.length > 0) this.savedReels = dbSavedReels.map((sr: any) => ({ ...sr, id: sr.id || sr._id.toString(), _id: undefined }));
      if (dbCallHistories && dbCallHistories.length > 0) this.callHistories = dbCallHistories.map((ch: any) => ({ ...ch, id: ch.id || ch._id.toString(), _id: undefined }));
      if (dbCallSessions && dbCallSessions.length > 0) this.callSessions = dbCallSessions.map((cs: any) => ({ ...cs, id: cs.id || cs._id.toString(), _id: undefined }));
      if (dbGroups && dbGroups.length > 0) this.groups = dbGroups.map((g: any) => ({ ...g, id: g.id || g._id.toString(), _id: undefined }));
      if (dbEvents && dbEvents.length > 0) this.events = dbEvents.map((e: any) => ({ ...e, id: e.id || e._id.toString(), _id: undefined }));
      if (dbMarketplaceProducts && dbMarketplaceProducts.length > 0) this.marketplaceProducts = dbMarketplaceProducts.map((mp: any) => ({ ...mp, id: mp.id || mp._id.toString(), _id: undefined }));
      if (dbLiveStreams && dbLiveStreams.length > 0) this.liveStreams = dbLiveStreams.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbLiveMessages && dbLiveMessages.length > 0) this.liveMessages = dbLiveMessages.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbAudioRooms && dbAudioRooms.length > 0) this.audioRooms = dbAudioRooms.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbRoomParticipants && dbRoomParticipants.length > 0) this.roomParticipants = dbRoomParticipants.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbCreatorProfiles && dbCreatorProfiles.length > 0) this.creatorProfiles = dbCreatorProfiles.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbSubscriptions && dbSubscriptions.length > 0) this.subscriptions = dbSubscriptions.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbDonations && dbDonations.length > 0) this.donations = dbDonations.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbBusinessProfiles && dbBusinessProfiles.length > 0) this.businessProfiles = dbBusinessProfiles.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbCampaigns && dbCampaigns.length > 0) this.campaigns = dbCampaigns.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbAdvertisements && dbAdvertisements.length > 0) this.advertisements = dbAdvertisements.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbCollections && dbCollections.length > 0) this.collections = dbCollections.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbAnalyticsList && dbAnalyticsList.length > 0) this.analyticsList = dbAnalyticsList.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));
      if (dbVerificationRequests && dbVerificationRequests.length > 0) this.verificationRequests = dbVerificationRequests.map((x: any) => ({ ...x, id: x.id || x._id.toString(), _id: undefined }));

      this.saveLocalOnly();
      console.log("Successfully loaded and initialized data from MongoDB!");
    } catch (err) {
      console.error("Failed to load data from MongoDB:", err);
    }
  }
}

export const localDb = new LocalDB();

// Global connection state
export let isConnectedToMongo = false;

export async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    console.log("No MONGODB_URI found. Utilizing resilient local file-based database storage.");
    return;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(mongoUri);
    isConnectedToMongo = true;
    console.log("Successfully connected to MongoDB Atlas!");
    
    // Load data from MongoDB to localDb
    await localDb.loadFromMongo();
  } catch (err) {
    console.error("MongoDB Atlas connection failed. Falling back to local file-based database storage.", err);
  }
}

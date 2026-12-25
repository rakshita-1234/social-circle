export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  website?: string;
  location?: string;
  isPrivate?: boolean;
  theme?: string;
  notificationsEnabled?: boolean;
  followers: string[]; // User IDs
  following: string[]; // User IDs
  createdAt: string;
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

export interface Post {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  images: string[];
  likes: string[]; // User IDs of people who liked
  commentsCount?: number;
  createdAt: string;
  isAd?: boolean;
  isVerified?: boolean;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface Story {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: string;
  views?: string[];
}

export interface UserStories {
  userId: string;
  username: string;
  userAvatar: string;
  stories: Story[];
}

export interface Message {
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

export interface ActiveChat {
  userId: string;
  username: string;
  name: string;
  avatarUrl: string;
  bio?: string;
  lastMessage: Message | null;
  unseenCount: number;
}

export interface Notification {
  id: string;
  receiverId: string;
  senderId: string;
  senderUsername: string;
  senderAvatar: string;
  type: 'like' | 'comment' | 'follow' | 'mention';
  postId?: string;
  message?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ReelComment {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface Reel {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  thumbnailUrl?: string;
  caption: string;
  likes: string[]; // userIds
  comments: ReelComment[];
  sharesCount: number;
  views: string[]; // userIds
  createdAt: string;
}

export interface CallHistory {
  id: string;
  callerId: string;
  receiverId: string;
  duration: number; // in seconds
  type: 'video' | 'voice';
  status: 'completed' | 'missed' | 'rejected' | 'no-answer';
  createdAt: string;
  caller?: {
    id: string;
    username: string;
    name: string;
    avatarUrl: string;
  };
  receiver?: {
    id: string;
    username: string;
    name: string;
    avatarUrl: string;
  };
}


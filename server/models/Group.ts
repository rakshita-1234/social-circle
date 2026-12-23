import mongoose, { Schema, Document } from 'mongoose';

export interface IGroupPost {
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

export interface IGroupMember {
  userId: string;
  role: 'admin' | 'moderator' | 'member';
  joinedAt: string;
}

export interface IGroupRequest {
  userId: string;
  requestedAt: string;
}

export interface IGroupInvite {
  userId: string;
  invitedBy: string;
  invitedAt: string;
}

export interface IGroup extends Document {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  avatarUrl: string;
  privacy: 'public' | 'private';
  rules: string[];
  admins: string[];
  moderators: string[];
  members: IGroupMember[];
  joinRequests: IGroupRequest[];
  invites: IGroupInvite[];
  posts: IGroupPost[];
  createdAt: Date;
}

const GroupSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: '' },
    coverUrl: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    privacy: { type: String, enum: ['public', 'private'], default: 'public' },
    rules: { type: [String], default: [] },
    admins: { type: [String], default: [] },
    moderators: { type: [String], default: [] },
    members: {
      type: [
        {
          userId: { type: String, required: true },
          role: { type: String, enum: ['admin', 'moderator', 'member'], default: 'member' },
          joinedAt: { type: String, required: true }
        }
      ],
      default: []
    },
    joinRequests: {
      type: [
        {
          userId: { type: String, required: true },
          requestedAt: { type: String, required: true }
        }
      ],
      default: []
    },
    invites: {
      type: [
        {
          userId: { type: String, required: true },
          invitedBy: { type: String, required: true },
          invitedAt: { type: String, required: true }
        }
      ],
      default: []
    },
    posts: {
      type: [
        {
          id: { type: String, required: true },
          userId: { type: String, required: true },
          username: { type: String, required: true },
          userAvatar: { type: String, required: true },
          content: { type: String, default: '' },
          images: { type: [String], default: [] },
          likes: { type: [String], default: [] },
          comments: [
            {
              id: { type: String, required: true },
              userId: { type: String, required: true },
              username: { type: String, required: true },
              userAvatar: { type: String, required: true },
              content: { type: String, required: true },
              createdAt: { type: String, required: true }
            }
          ],
          createdAt: { type: String, required: true }
        }
      ],
      default: []
    }
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Group as mongoose.Model<IGroup>) || mongoose.model<IGroup>('Group', GroupSchema);

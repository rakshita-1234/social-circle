import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  id: string; // Keep custom string ID to stay aligned with the existing codebase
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
  followers: string[];
  following: string[];
  createdAt: Date;
  resetPasswordTokenHash?: string;
  resetPasswordExpires?: Date;
}

const UserSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    passwordHash: { type: String, required: true },
    bio: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    coverUrl: { type: String, default: '' },
    website: { type: String, default: '' },
    location: { type: String, default: '' },
    isPrivate: { type: Boolean, default: false },
    theme: { type: String, default: 'light' },
    notificationsEnabled: { type: Boolean, default: true },
    followers: { type: [String], default: [] },
    following: { type: [String], default: [] },
    resetPasswordTokenHash: { type: String, default: null },
    resetPasswordExpires: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.User as mongoose.Model<IUser>) || mongoose.model<IUser>('User', UserSchema);

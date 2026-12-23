import mongoose, { Schema, Document } from 'mongoose';

export interface IEventChat {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface IEvent extends Document {
  id: string;
  title: string;
  description: string;
  bannerUrl: string;
  privacy: 'public' | 'private';
  date: string;
  time: string;
  location: string;
  meetingLink?: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  going: string[];
  interested: string[];
  notGoing: string[];
  invites: string[];
  gallery: string[];
  chat: IEventChat[];
  createdAt: Date;
}

const EventSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    bannerUrl: { type: String, default: '' },
    privacy: { type: String, enum: ['public', 'private'], default: 'public' },
    date: { type: String, required: true },
    time: { type: String, required: true },
    location: { type: String, required: true },
    meetingLink: { type: String, default: '' },
    hostId: { type: String, required: true, index: true },
    hostName: { type: String, required: true },
    hostAvatar: { type: String, required: true },
    going: { type: [String], default: [] },
    interested: { type: [String], default: [] },
    notGoing: { type: [String], default: [] },
    invites: { type: [String], default: [] },
    gallery: { type: [String], default: [] },
    chat: {
      type: [
        {
          id: { type: String, required: true },
          userId: { type: String, required: true },
          username: { type: String, required: true },
          userAvatar: { type: String, required: true },
          content: { type: String, required: true },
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

export default (mongoose.models.Event as mongoose.Model<IEvent>) || mongoose.model<IEvent>('Event', EventSchema);

import mongoose, { Schema, Document } from 'mongoose';

export interface IHashtag extends Document {
  id: string;
  name: string;
  count: number;
  posts: string[];
  createdAt: Date;
}

const HashtagSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, unique: true, index: true },
    count: { type: Number, default: 1 },
    posts: { type: [String], default: [] },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Hashtag as mongoose.Model<IHashtag>) || mongoose.model<IHashtag>('Hashtag', HashtagSchema);

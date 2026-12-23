import mongoose, { Schema, Document } from 'mongoose';

export interface ICollection extends Document {
  id: string;
  userId: string;
  name: string;
  postIds: string[];
  reelIds: string[];
  createdAt: Date;
}

const CollectionSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    postIds: { type: [String], default: [] },
    reelIds: { type: [String], default: [] },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Collection as mongoose.Model<ICollection>) || mongoose.model<ICollection>('Collection', CollectionSchema);

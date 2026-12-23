import mongoose, { Schema, Document } from 'mongoose';

export interface ISavedReel extends Document {
  id: string;
  userId: string;
  reelId: string;
  createdAt: Date;
}

const SavedReelSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    reelId: { type: String, required: true, index: true }
  },
  {
    timestamps: true
  }
);

// Unique pairing index
SavedReelSchema.index({ userId: 1, reelId: 1 }, { unique: true });

export default (mongoose.models.SavedReel as mongoose.Model<ISavedReel>) || mongoose.model<ISavedReel>('SavedReel', SavedReelSchema);

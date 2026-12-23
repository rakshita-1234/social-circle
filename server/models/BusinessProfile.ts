import mongoose, { Schema, Document } from 'mongoose';

export interface IBusinessProfile extends Document {
  id: string;
  userId: string;
  businessName: string;
  category: string;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  address?: string;
  hours?: string; // e.g., "9:00 AM - 5:00 PM"
  isVerified: boolean;
  createdAt: Date;
}

const BusinessProfileSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, unique: true, index: true },
    businessName: { type: String, required: true },
    category: { type: String, required: true },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, default: '' },
    website: { type: String, default: '' },
    address: { type: String, default: '' },
    hours: { type: String, default: '' },
    isVerified: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.BusinessProfile as mongoose.Model<IBusinessProfile>) || mongoose.model<IBusinessProfile>('BusinessProfile', BusinessProfileSchema);

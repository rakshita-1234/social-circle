import mongoose, { Schema, Document } from 'mongoose';

export interface IMarketplaceProduct extends Document {
  id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  images: string[];
  sellerId: string;
  sellerName: string;
  sellerAvatar: string;
  location: string;
  savedBy: string[];
  createdAt: Date;
}

const MarketplaceProductSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true },
    category: { type: String, required: true, index: true },
    images: { type: [String], default: [] },
    sellerId: { type: String, required: true, index: true },
    sellerName: { type: String, required: true },
    sellerAvatar: { type: String, required: true },
    location: { type: String, default: '' },
    savedBy: { type: [String], default: [] }
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.MarketplaceProduct as mongoose.Model<IMarketplaceProduct>) || mongoose.model<IMarketplaceProduct>('MarketplaceProduct', MarketplaceProductSchema);

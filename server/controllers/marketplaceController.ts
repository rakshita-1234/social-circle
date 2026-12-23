import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { localDb, isConnectedToMongo } from '../db.js';
import MarketplaceProduct from '../models/MarketplaceProduct.js';

const generateId = () => Math.random().toString(36).substring(2, 15);

export const createListing = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { title, description, price, category, images, location } = req.body;
    if (!title || price === undefined || !category) {
      res.status(400).json({ error: 'Title, price, and category are required' });
      return;
    }

    const seller = req.user!;
    const productData = {
      id: generateId(),
      title,
      description: description || '',
      price: Number(price),
      category,
      images: images || [],
      sellerId: seller.id,
      sellerName: seller.name,
      sellerAvatar: seller.avatarUrl,
      location: location || seller.location || '',
      savedBy: [],
      createdAt: new Date()
    };

    if (isConnectedToMongo) {
      const dbProduct = new MarketplaceProduct(productData);
      await dbProduct.save();
      productData.id = dbProduct._id.toString();
    }

    localDb.marketplaceProducts.push(productData);
    localDb.save();

    res.status(201).json({ message: 'Marketplace product created', product: productData });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to list product' });
  }
};

export const getListings = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { search, category, minPrice, maxPrice, location } = req.query;
    let list = [...localDb.marketplaceProducts];

    if (search) {
      const term = String(search).toLowerCase();
      list = list.filter(p => p.title.toLowerCase().includes(term) || p.description.toLowerCase().includes(term));
    }

    if (category) {
      list = list.filter(p => p.category === category);
    }

    if (minPrice) {
      list = list.filter(p => p.price >= Number(minPrice));
    }

    if (maxPrice) {
      list = list.filter(p => p.price <= Number(maxPrice));
    }

    if (location) {
      const locTerm = String(location).toLowerCase();
      list = list.filter(p => p.location.toLowerCase().includes(locTerm));
    }

    res.json({ products: list });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve listings' });
  }
};

export const getListingById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const product = localDb.marketplaceProducts.find(p => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Product listing not found' });
      return;
    }
    res.json({ product });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to retrieve product details' });
  }
};

export const toggleSaveListing = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const currentUser = req.user!;

    const index = localDb.marketplaceProducts.findIndex(p => p.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }

    const product = localDb.marketplaceProducts[index];
    if (!product.savedBy) product.savedBy = [];

    const savedIndex = product.savedBy.indexOf(currentUser.id);
    if (savedIndex > -1) {
      product.savedBy.splice(savedIndex, 1);
    } else {
      product.savedBy.push(currentUser.id);
    }

    if (isConnectedToMongo) {
      await MarketplaceProduct.updateOne({ id }, { $set: { savedBy: product.savedBy } });
    }

    localDb.marketplaceProducts[index] = product;
    localDb.save();

    res.json({ message: 'Saved status toggled', savedBy: product.savedBy });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to save listing' });
  }
};

export const contactSeller = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { message } = req.body;
    const buyer = req.user!;

    const product = localDb.marketplaceProducts.find(p => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Listing not found' });
      return;
    }

    if (product.sellerId === buyer.id) {
      res.status(400).json({ error: 'Cannot buy or contact your own listing' });
      return;
    }

    // Send automated/real message inside the system's chat log!
    // Let's create a chat message from buyer to seller
    const sellerId = product.sellerId;
    const textContent = message || `Hi ${product.sellerName}! Is the "${product.title}" listed for $${product.price} still available?`;

    const chatMsg = {
      id: generateId(),
      senderId: buyer.id,
      receiverId: sellerId,
      content: textContent,
      isSeen: false,
      createdAt: new Date().toISOString()
    };

    localDb.messages.push(chatMsg);

    // Ensure conversation exists
    let conv = localDb.conversations.find(c => 
      c.participants.includes(buyer.id) && c.participants.includes(sellerId)
    );

    if (!conv) {
      conv = {
        id: generateId(),
        participants: [buyer.id, sellerId],
        lastMessageId: chatMsg.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      localDb.conversations.push(conv);
    } else {
      conv.lastMessageId = chatMsg.id;
      conv.updatedAt = new Date().toISOString();
    }

    localDb.save();

    res.json({ message: 'Seller contacted successfully! Check your chats for their response.', chatMessage: chatMsg });
  } catch (err: any) {
    res.status(500).json({ error: 'Failed to contact seller' });
  }
};

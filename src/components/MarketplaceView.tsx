import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Store, Plus, Search, Tag, MapPin, Heart, MessageSquare, 
  ArrowLeft, ImageIcon, Check, Share2, AlertCircle, Trash2, 
  Filter, Sparkles, ChevronLeft, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface MarketplaceProduct {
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
  createdAt: string;
}

const CATEGORIES = ['Electronics', 'Fashion & Clothing', 'Home & Living', 'Vehicles', 'Entertainment & Books', 'Other'];

export const MarketplaceView: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<MarketplaceProduct | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Filtering & Querying States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'saved' | 'my'>('all');

  // Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Electronics');
  const [newLocation, setNewLocation] = useState('');
  const [newImages, setNewImages] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState('');

  // Active picture slideshow state
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Inquiry form state
  const [inquiryText, setInquiryText] = useState('');
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    fetchListings();
  }, [searchQuery, selectedCategory, minPrice, maxPrice, locationFilter]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchListings = async (syncSelected = true) => {
    try {
      setLoading(true);
      let query = `/api/marketplace?search=${encodeURIComponent(searchQuery)}`;
      if (selectedCategory) query += `&category=${encodeURIComponent(selectedCategory)}`;
      if (minPrice) query += `&minPrice=${encodeURIComponent(minPrice)}`;
      if (maxPrice) query += `&maxPrice=${encodeURIComponent(maxPrice)}`;
      if (locationFilter) query += `&location=${encodeURIComponent(locationFilter)}`;

      const res = await axios.get(query);
      setProducts(res.data.products || []);

      if (syncSelected) {
        setSelectedProduct((prev) => {
          if (!prev) return null;
          return (res.data.products || []).find((p: MarketplaceProduct) => p.id === prev.id) || prev;
        });
      }
    } catch (err) {
      console.error('Failed to load listings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPrice || !newCategory) {
      showToast('Title, price, and category are required', 'error');
      return;
    }

    try {
      const res = await axios.post('/api/marketplace', {
        title: newTitle,
        description: newDesc,
        price: Number(newPrice),
        category: newCategory,
        location: newLocation,
        images: newImages.length > 0 ? newImages : ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80']
      });
      showToast('Listing published successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchListings();
      if (res.data.product) {
        setSelectedProduct(res.data.product);
        setActiveImageIdx(0);
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to publish listing', 'error');
    }
  };

  const resetForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewPrice('');
    setNewCategory('Electronics');
    setNewLocation('');
    setNewImages([]);
    setImageInput('');
  };

  const handleAddImage = () => {
    if (imageInput.trim()) {
      setNewImages([...newImages, imageInput.trim()]);
      setImageInput('');
    }
  };

  const handleRemoveImage = (idx: number) => {
    setNewImages(newImages.filter((_, i) => i !== idx));
  };

  const handleToggleSave = async (product: MarketplaceProduct) => {
    try {
      const res = await axios.post(`/api/marketplace/${product.id}/save`);
      const isSavedNow = res.data.savedBy?.includes(user?.id);
      showToast(isSavedNow ? 'Listing added to saved bookmarks' : 'Listing removed from bookmarks');
      fetchListings();
    } catch (err) {
      console.error('Failed to toggle save status:', err);
    }
  };

  const handleContactSeller = async () => {
    if (!selectedProduct) return;
    try {
      await axios.post(`/api/marketplace/${selectedProduct.id}/contact`, {
        message: inquiryText
      });
      showToast('Inquiry message sent! Check your inbox for their reply.');
      setInquiryText('');
      fetchListings();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to submit inquiry', 'error');
    }
  };

  const generateShareLink = (product: MarketplaceProduct) => {
    const shareUrl = `${window.location.origin}/marketplace/${product.id}`;
    navigator.clipboard.writeText(shareUrl);
    showToast('Listing share link copied!');
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setMinPrice('');
    setMaxPrice('');
    setLocationFilter('');
  };

  const filteredProducts = products.filter(p => {
    if (activeTab === 'saved') {
      return p.savedBy?.includes(user?.id || '');
    }
    if (activeTab === 'my') {
      return p.sellerId === user?.id;
    }
    return true;
  });

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-6 min-h-[600px] relative">
      
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 ${
              toast.type === 'success' 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-100' 
                : 'bg-rose-50 text-rose-800 border-rose-100'
            }`}
          >
            <AlertCircle className="h-4 w-4" />
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {!selectedProduct ? (
        <div>
          {/* Main List Layout */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-800 flex items-center gap-2">
                <Store className="h-6 w-6 text-emerald-500" />
                Bento Marketplace
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Sell items or discover deals in your local community</p>
            </div>
            
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition cursor-pointer self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" />
              Sell Item
            </button>
          </div>

          {/* Tab Filter buttons */}
          <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3 mb-5">
            {['all', 'saved', 'my'].map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab as any);
                  handleClearFilters();
                }}
                className={`px-3 sm:px-4 py-2 sm:py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap capitalize ${
                  activeTab === tab ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-100' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                {tab === 'all' ? 'All Listings' : tab === 'saved' ? 'Saved Bookmarks' : 'My Listings'}
              </button>
            ))}
          </div>

          {/* Advanced Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-xs font-medium text-slate-700 focus:outline-none"
              />
            </div>

            <div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>

            <div className="flex gap-2">
              <input
                type="number"
                placeholder="Min $"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-1/2 min-w-0 bg-white border border-slate-200 rounded-xl py-2 px-2 text-xs text-center text-slate-700 focus:outline-none"
              />
              <input
                type="number"
                placeholder="Max $"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-1/2 min-w-0 bg-white border border-slate-200 rounded-xl py-2 px-2 text-xs text-center text-slate-700 focus:outline-none"
              />
            </div>

            <div className="relative">
              <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Location..."
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-3 text-xs font-medium text-slate-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50 animate-pulse p-3 space-y-2">
                  <div className="aspect-square bg-slate-200 rounded-xl w-full" />
                  <div className="h-4 bg-slate-200 rounded w-2/3" />
                  <div className="h-3 bg-slate-200 rounded w-1/3" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-12">
              <Store className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-500">No products found</p>
              <p className="text-xs text-slate-400 mt-1">Try resetting filters or post something to sell!</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredProducts.map((product) => {
                const isSaved = product.savedBy?.includes(user?.id || '');
                return (
                  <div 
                    key={product.id} 
                    className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/50 hover:shadow-md transition-all duration-300 flex flex-col group relative"
                  >
                    {/* Item Image */}
                    <div className="aspect-square w-full bg-slate-200 relative overflow-hidden">
                      <img 
                        src={product.images && product.images.length > 0 ? product.images[0] : ''} 
                        alt="" 
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300" 
                      />
                      
                      {/* Price tag badge */}
                      <div className="absolute bottom-2 left-2 bg-slate-900/90 text-white font-extrabold text-xs px-2.5 py-1 rounded-lg backdrop-blur-sm shadow-md">
                        ${product.price}
                      </div>

                      {/* Bookmark button */}
                      <button
                        aria-label={isSaved ? 'Remove bookmark' : 'Save listing'}
                        onClick={() => handleToggleSave(product)}
                        className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-sm border transition shadow-sm ${
                          isSaved 
                            ? 'bg-rose-50 text-rose-600 border-rose-100' 
                            : 'bg-white/85 text-slate-400 border-white/20 hover:text-slate-600'
                        }`}
                      >
                        <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-[9px] font-extrabold uppercase bg-slate-100 text-slate-400 px-2 py-0.5 rounded-full tracking-wider">
                          {product.category}
                        </span>
                        
                        <h4 
                          onClick={() => {
                            setSelectedProduct(product);
                            setActiveImageIdx(0);
                          }}
                          className="font-bold text-xs text-slate-800 hover:text-emerald-600 transition cursor-pointer mt-1.5 line-clamp-1"
                        >
                          {product.title}
                        </h4>

                        <p className="text-[10px] text-slate-400 flex items-center gap-0.5 mt-1 font-semibold truncate">
                          <MapPin className="h-3 w-3 text-slate-300" />
                          <span>{product.location}</span>
                        </p>
                      </div>

                      <div className="border-t border-slate-100/70 pt-2.5 mt-3 flex justify-between items-center">
                        <button
                          aria-label="Share listing"
                          onClick={() => generateShareLink(product)}
                          className="p-1 hover:bg-slate-150 rounded-lg text-slate-400 hover:text-slate-600 transition"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        
                        <button
                          onClick={() => {
                            setSelectedProduct(product);
                            setActiveImageIdx(0);
                          }}
                          className="text-[10px] font-extrabold text-white bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 rounded-lg transition"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* ================= PRODUCT DETAILS VIEW ================= */
        <div>
          {/* Back Trigger */}
          <button
            onClick={() => {
              setSelectedProduct(null);
              fetchListings(false);
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 mb-4 transition cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Marketplace
          </button>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left side: Images slideshow */}
            <div className="space-y-4">
              <div className="aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-150 relative">
                <img 
                  src={selectedProduct.images && selectedProduct.images.length > 0 ? selectedProduct.images[activeImageIdx] : ''} 
                  alt="" 
                  className="w-full h-full object-cover" 
                />

                {/* Left/Right switches */}
                {selectedProduct.images && selectedProduct.images.length > 1 && (
                  <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none">
                    <button
                      onClick={() => setActiveImageIdx(prev => (prev === 0 ? selectedProduct.images.length - 1 : prev - 1))}
                      className="p-1.5 bg-white/95 text-slate-700 rounded-full border border-slate-100 shadow pointer-events-auto hover:bg-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setActiveImageIdx(prev => (prev === selectedProduct.images.length - 1 ? 0 : prev + 1))}
                      className="p-1.5 bg-white/95 text-slate-700 rounded-full border border-slate-100 shadow pointer-events-auto hover:bg-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Thumbnails row */}
              {selectedProduct.images && selectedProduct.images.length > 1 && (
                <div className="flex gap-2">
                  {selectedProduct.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveImageIdx(idx)}
                      className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition ${
                        activeImageIdx === idx ? 'border-emerald-500 scale-95 shadow-sm' : 'border-transparent hover:border-slate-200'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right side: Product Metadata & Contact Form */}
            <div className="flex flex-col justify-between">
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-100">
                    {selectedProduct.category}
                  </span>
                  
                  <h3 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight mt-2.5">{selectedProduct.title}</h3>
                  
                  <div className="flex items-center gap-2.5 mt-2">
                    <span className="text-lg font-extrabold text-slate-900">${selectedProduct.price}</span>
                    <span className="text-xs text-slate-400 font-semibold">•</span>
                    <span className="text-xs text-slate-400 flex items-center gap-0.5 font-semibold">
                      <MapPin className="h-3.5 w-3.5 text-slate-300" />
                      {selectedProduct.location}
                    </span>
                  </div>
                </div>

                {/* Seller Detail Card */}
                <div className="border border-slate-100 rounded-xl p-3.5 bg-slate-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src={selectedProduct.sellerAvatar} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-200" />
                    <div>
                      <p className="text-xs font-bold text-slate-700">{selectedProduct.sellerName}</p>
                      <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest">Listing Seller</span>
                    </div>
                  </div>

                  <span className="text-[10px] text-slate-400 font-medium">
                    Posted on {new Date(selectedProduct.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="border border-slate-100 rounded-xl p-4 bg-white shadow-sm">
                  <h4 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-2">Item Description</h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {selectedProduct.description || 'No description supplied by the seller.'}
                  </p>
                </div>
              </div>

              {/* Inquiry and Save block */}
              <div className="border-t border-slate-100/80 pt-5 mt-6 space-y-4">
                
                {/* Save and Share row */}
                <div className="flex gap-2.5">
                  <button
                    onClick={() => handleToggleSave(selectedProduct)}
                    className={`flex-1 flex items-center justify-center gap-2 border px-4 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectedProduct.savedBy?.includes(user?.id || '')
                        ? 'bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-100'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${selectedProduct.savedBy?.includes(user?.id || '') ? 'fill-current' : ''}`} />
                    <span>{selectedProduct.savedBy?.includes(user?.id || '') ? 'Saved' : 'Save Bookmark'}</span>
                  </button>

                  <button
                    onClick={() => generateShareLink(selectedProduct)}
                    className="flex-1 flex items-center justify-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 transition cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Copy Share Link</span>
                  </button>
                </div>

                {/* Contact Seller Panel */}
                {selectedProduct.sellerId !== user?.id ? (
                  <div className="border border-emerald-100 rounded-2xl p-4 bg-emerald-50/10 space-y-3">
                    <h5 className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
                      <MessageSquare className="h-4.5 w-4.5" />
                      Inquire / Message Seller
                    </h5>
                    
                    <textarea
                      placeholder={`Hi ${selectedProduct.sellerName}! Is the "${selectedProduct.title}" still available?`}
                      value={inquiryText}
                      onChange={(e) => setInquiryText(e.target.value)}
                      rows={2}
                      className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-700 focus:outline-none"
                    />

                    <button
                      onClick={handleContactSeller}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs py-2.5 rounded-xl transition cursor-pointer shadow-sm shadow-emerald-500/15"
                    >
                      Send Message to Seller
                    </button>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-slate-100 text-center rounded-xl text-xs font-bold text-slate-500">
                    This is your listing.
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CREATE PRODUCT MODAL */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <h3 className="font-extrabold text-slate-800 text-sm tracking-tight flex items-center gap-1.5">
                  <Store className="h-5 w-5 text-emerald-500" />
                  List a New Item for Sale
                </h3>
                <button 
                  aria-label="Close modal"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1 hover:bg-slate-200 rounded-lg transition text-slate-400"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateListing} className="p-5 space-y-4 overflow-y-auto max-h-[450px]">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Item Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mechanical Keyboard, Leather Jacket"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Price ($) *</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 75"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Category *</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 focus:outline-none"
                    >
                      {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Item Location</label>
                    <input
                      type="text"
                      placeholder="e.g. Berkeley, CA"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Description</label>
                  <textarea
                    placeholder="Describe item condition, features, dimensions, brand, or delivery constraints..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    rows={2}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700 placeholder-slate-400 resize-none"
                  />
                </div>

                {/* Multiple Images row */}
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Item Images</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Paste image URL or base64..."
                      value={imageInput}
                      onChange={(e) => setImageInput(e.target.value)}
                      className="flex-1 bg-slate-50 border border-slate-100 rounded-xl py-2 px-3 text-xs font-medium text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={handleAddImage}
                      className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold px-4 cursor-pointer"
                    >
                      Add Image
                    </button>
                  </div>

                  {newImages.length > 0 && (
                    <div className="grid grid-cols-5 gap-2 p-2 bg-slate-50 rounded-xl border border-slate-100">
                      {newImages.map((img, idx) => (
                        <div key={idx} className="aspect-square rounded-lg overflow-hidden border border-slate-200 relative">
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          <button 
                            type="button" 
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-0.5 right-0.5 p-0.5 bg-black/60 rounded-full text-white hover:bg-black/80"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-50 px-4 py-2.5 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition cursor-pointer shadow-sm shadow-emerald-500/15"
                  >
                    Post Listing
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

interface XProps {
  className?: string;
}

const X: React.FC<XProps> = ({ className }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    fill="none" 
    viewBox="0 0 24 24" 
    strokeWidth={2.5} 
    stroke="currentColor" 
    className={className}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

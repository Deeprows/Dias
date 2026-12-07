import React, { useState } from 'react';
import { uploadDiasFile } from '../lib/api';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  Upload, 
  ArrowRight, 
  Building2,
  Sparkles,
  Trash2,
  Clock,
  Crown,
  Zap
} from 'lucide-react';
import { Category, CountryHub, ProductCondition, Product, SellerSubscription } from '../types';

interface PostAdModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  countries: CountryHub[];
  activeCountry: CountryHub;
  activeCity: string;
  onAddProduct: (product: Partial<Product>) => Promise<void> | void;
  sellerSubscription?: SellerSubscription;
  currentActiveCount?: number;
  onOpenPlansModal?: () => void;
  sellerName?: string;
  sellerVerified?: boolean;
}

export const PostAdModal: React.FC<PostAdModalProps> = ({
  isOpen,
  onClose,
  categories,
  countries,
  activeCountry,
  activeCity,
  onAddProduct,
  sellerSubscription,
  currentActiveCount = 0,
  onOpenPlansModal,
  sellerName,
  sellerVerified = false,
}) => {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'groceries');
  const [price, setPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Brand New');
  const [countryCode, setCountryCode] = useState(activeCountry.code);
  const [city, setCity] = useState(activeCity);
  const [inspectionPreference, setInspectionPreference] = useState<'physical_hub' | 'remote_reviewed'>('physical_hub');
  const [description, setDescription] = useState('');
  
  const [images, setImages] = useState<string[]>([]);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [promotionTier, setPromotionTier] = useState<'free' | 'paid_homepage'>('free');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleUploadImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (images.length + selected.length > 10) {
      setUploadError('You can upload up to 10 photos per listing.');
      return;
    }
    setIsUploadingImages(true);
    setUploadError(null);
    try {
      const uploaded: string[] = [];
      for (const file of selected) {
        if (!file.type.startsWith('image/')) throw new Error('Choose image files only.');
        if (file.size > 8 * 1024 * 1024) throw new Error('Each photo must be 8 MB or smaller.');
        const result = await uploadDiasFile(file, 'listing');
        if (!result.url) throw new Error('The upload service did not return a public photo URL.');
        uploaded.push(result.url);
      }
      setImages((previous) => [...previous, ...uploaded]);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Photo upload failed. Please try again.');
    } finally {
      setIsUploadingImages(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (images.length === 0) { setSubmitError('Upload at least one real product photo.'); return; }
    if (isUploadingImages) { setSubmitError('Wait for your photos to finish uploading.'); return; }
    if (!title.trim() || !Number.isFinite(Number(price)) || Number(price) <= 0) { setSubmitError('Enter a valid title and price.'); return; }
    const targetCountry = countries.find(c => c.code === countryCode) || activeCountry;
    
    const newProduct: Partial<Product> = {
      id: 'prod-' + Date.now(),
      title: title || 'New Artisan Diaspora Listing',
      slug: (title || 'new-listing').toLowerCase().replace(/\s+/g, '-'),
      description: description || 'Authentic premium listing on Diaspora Mall.',
      price: parseFloat(price) || 120000,
      priceFormatted: `₦ ${(parseFloat(price) || 120000).toLocaleString()}`,
      categoryId: categoryId,
      categoryName: categories.find(c => c.id === categoryId)?.name || 'Food & Agriculture',
      condition: condition,
      stock: 5,
      images,
      seller: {
        id: 'seller-current-user',
        storeName: sellerName?.trim() || 'New Seller',
        logo: '',
        description: 'Independent verified creator and diaspora trader.',
        rating: 0,
        reviewCount: 0,
        completedOrders: 0,
        location: {
          country: targetCountry.name,
          countryCode: targetCountry.code,
          city: city,
          flag: targetCountry.flag,
        },
        memberSince: 'Today',
        isIdentityVerified: sellerVerified,
        isSellerVerified: sellerVerified,
        responseTime: '< 5 mins',
        phoneContact: '',
      },
      location: {
        country: targetCountry.name,
        countryCode: targetCountry.code,
        city: city,
        flag: targetCountry.flag,
      },
      isInspected: false,
      inspectionType: inspectionPreference,
      deliveryOptions: {
        hubPickupAvailable: true,
        localDelivery: true,
        internationalShipping: true,
        estimatedDays: '2 - 4 days',
        shippingFeeUSD: 15,
      },
      sellerTenure: 'NEW SELLER',
      conditionBadge: condition,
      badgeType: promotionTier === 'paid_homepage' ? 'crown' : 'verified',
      isPromoted: promotionTier === 'paid_homepage',
      isPaidPromotion: promotionTier === 'paid_homepage',
      promoType: promotionTier === 'paid_homepage' ? 'Homepage Showcase' : undefined,
      postedTime: 'Just now',
      isNewlyListed: true,
      viewsCount: 1,
      likesCount: 0,
      status: 'pending', // REQUIRED: Posts must go under review before going live
      createdAt: new Date().toISOString(),
    };

    try {
      await onAddProduct(newProduct);
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Your listing could not be submitted.');
      return;
    }
    setTimeout(() => {
      setSubmitted(false);
      setStep(1);
      onClose();
    }, 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-[#FAF8F5]">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF6600]" />
              <span>Post an Ad / List Product</span>
            </h2>
            <p className="text-[11px] text-slate-500">Step {step} of 3 · Subject to Admin Review</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto">
          {submitted ? (
            <div className="text-center py-8 space-y-3">
              <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto">
                <Clock className="w-8 h-8 text-amber-600 animate-spin" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Submitted for Admin Review!</h3>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                Your ad is currently under review by our moderation team. Once approved by an admin, it will go live on Diaspora Mall.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {sellerSubscription && (
                <div className="p-3 bg-orange-50/70 border border-orange-200 rounded-xl flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-800">
                      {sellerSubscription.name}:
                    </span>{' '}
                    <span className="text-slate-600">
                      Free Basic Listing ({currentActiveCount} of {sellerSubscription.listingLimit >= 999 ? 'Unlimited' : sellerSubscription.listingLimit} used)
                    </span>
                  </div>
                  {currentActiveCount >= sellerSubscription.listingLimit && onOpenPlansModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPlansModal();
                      }}
                      className="px-2.5 py-1 bg-[#FF6600] text-white font-bold rounded-lg text-[11px] cursor-pointer"
                    >
                      Upgrade Limit
                    </button>
                  )}
                </div>
              )}

              {step === 1 && (
                <div className="space-y-3.5 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Product Title *
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g. Toyota Corolla 2021 or Kente Ceremonial Cloth"
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Price (₦ NGN) *
                      </label>
                      <input
                        type="number"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        placeholder="e.g. 5500000"
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Condition *
                      </label>
                      <select
                        value={condition}
                        onChange={(e) => setCondition(e.target.value as ProductCondition)}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                      >
                        <option value="Brand New">Brand New</option>
                        <option value="Like New">Like New</option>
                        <option value="Excellent">Excellent Condition</option>
                        <option value="Good">Good Condition</option>
                        <option value="Refurbished">Refurbished</option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="w-full py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span>Continue to Location & Hubs</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3.5 animate-in fade-in">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Country *
                      </label>
                      <select
                        value={countryCode}
                        onChange={(e) => {
                          setCountryCode(e.target.value);
                          const c = countries.find(item => item.code === e.target.value);
                          if (c && c.cities.length > 0) setCity(c.cities[0]);
                        }}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                      >
                        {countries.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        City / Region *
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Lagos, Ikeja"
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Trust & Verification Method *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div
                        onClick={() => setInspectionPreference('physical_hub')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          inspectionPreference === 'physical_hub'
                            ? 'bg-orange-50/80 border-[#FF6600] ring-1 ring-[#FF6600]'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-0.5">
                          <Building2 className="w-3.5 h-3.5 text-[#FF6600]" />
                          <span>Physical Hub Check</span>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          Verified inspection at regional hub.
                        </p>
                      </div>

                      <div
                        onClick={() => setInspectionPreference('remote_reviewed')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          inspectionPreference === 'remote_reviewed'
                            ? 'bg-orange-50/80 border-[#FF6600] ring-1 ring-[#FF6600]'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-slate-900 mb-0.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-orange-600" />
                          <span>Remote Review</span>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          Verified ID & document screening.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="w-1/3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="w-2/3 py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Next: Product Images</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {submitError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] font-semibold text-red-700">{submitError}</p>}

              {step === 3 && (
                <div className="space-y-3.5 animate-in fade-in">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description & Details
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Provide detailed description, specifications, and condition notes..."
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Product Images ({images.length} added) *
                    </label>

                    <div className="grid grid-cols-4 gap-2 mb-2.5">
                      {images.map((img, idx) => (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 bg-slate-100 group">
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-80 hover:opacity-100 cursor-pointer"
                            title="Remove image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <label className="flex items-center justify-center gap-2 w-full p-3 rounded-xl border border-dashed border-orange-300 bg-orange-50 text-[#D94F00] text-xs font-bold cursor-pointer hover:bg-orange-100">
                        <Upload className="w-4 h-4" />
                        <span>{isUploadingImages ? 'Uploading photos…' : 'Choose photos from your device'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          disabled={isUploadingImages || images.length >= 10}
                          onChange={(e) => { void handleUploadImages(e.target.files); e.currentTarget.value = ''; }}
                          className="sr-only"
                        />
                      </label>
                      <p className="text-[10px] text-slate-500">JPG, PNG or WebP · 8 MB maximum per photo · Up to 10 photos</p>
                      {uploadError && <p role="alert" className="text-[11px] font-semibold text-red-600">{uploadError}</p>}
                    </div>
                  </div>

                  {/* Visibility & Placement Tier Selector */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold text-slate-800">
                      Visibility & Front Page Placement *
                    </label>
                    <div className="grid grid-cols-1 gap-2.5">
                      <div
                        onClick={() => setPromotionTier('free')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all ${
                          promotionTier === 'free'
                            ? 'bg-slate-50 border-slate-900 ring-2 ring-slate-800/10'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                            <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                            <span>Standard Free Ad</span>
                          </div>
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-bold rounded-full">
                            Free (₦0)
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          Published directly inside its specific category. <strong className="text-slate-800">Does not appear on the front page</strong>, which is reserved exclusively for paid promotions.
                        </p>
                      </div>

                      <div
                        onClick={() => setPromotionTier('paid_homepage')}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all relative overflow-hidden ${
                          promotionTier === 'paid_homepage'
                            ? 'bg-orange-50/90 border-[#FF6600] ring-2 ring-[#FF6600]/30'
                            : 'bg-white border-orange-200 hover:border-orange-300'
                        }`}
                      >
                        <div className="absolute top-0 right-0 bg-[#FF6600] text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-bl-lg">
                          Recommended
                        </div>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900 text-xs">
                            <Crown className="w-4 h-4 text-amber-500 fill-amber-400" />
                            <span>Paid Front Page Promotion & VIP Spotlight</span>
                          </div>
                          <span className="px-2 py-0.5 bg-orange-100 text-[#FF6600] text-[10px] font-extrabold rounded-full mr-16">
                            ₦3,500 / wk
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-700 leading-relaxed">
                          ⚡ <strong>Guaranteed Front Page placement</strong>: Featured directly on the homepage feed and showcases your <strong>seller profile at the top of the front page</strong> for 10x diaspora visibility.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Note: This ad will be sent to the Admin Moderation Dashboard for review before going live.</span>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="w-1/3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="w-2/3 py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Submit for Admin Review</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  MapPin, 
  Star, 
  CheckCircle2, 
  Truck, 
  Phone, 
  MessageCircle, 
  Heart, 
  ShoppingBag, 
  AlertTriangle, 
  FileText,
  Clock,
  Send,
  Building2
} from 'lucide-react';
import { Product } from '../types';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  selectedCurrency: string;
  currencyRate: number;
  currencySymbol: string;
  onAddToCart: (product: Product, quantity: number) => void;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  currencyRate,
  currencySymbol,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [showOfferInput, setShowOfferInput] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerSent, setOfferSent] = useState(false);
  const [contactRevealed, setContactRevealed] = useState(false);

  if (!product) return null;

  const convertedPrice = Math.round(product.price * currencyRate);
  const convertedOriginalPrice = product.originalPrice 
    ? Math.round(product.originalPrice * currencyRate) 
    : null;

  const handleSendOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (offerAmount) {
      setOfferSent(true);
      setTimeout(() => {
        setOfferSent(false);
        setShowOfferInput(false);
        setOfferAmount('');
      }, 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-100 bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {product.categoryName}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="text-xs font-medium text-slate-600">{product.condition}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onToggleWishlist(product.id)}
              className="p-2 text-slate-500 hover:text-red-500 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Save to Wishlist"
            >
              <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left: Product Images */}
            <div className="md:col-span-6 space-y-3">
              <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <img
                  src={product.images[selectedImageIndex] || product.images[0]}
                  alt={product.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />

                {/* Inspection Tag */}
                {product.isInspected && (
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0A3D2E] text-white text-xs font-bold shadow-md">
                    <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                    <span>
                      {product.inspectionType === 'physical_hub' ? 'Physical Hub Inspected' : 'Remote Verified'}
                    </span>
                  </div>
                )}
              </div>

              {/* Thumbnail Bar */}
              {product.images.length > 1 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {product.images.map((img, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                        selectedImageIndex === idx ? 'border-[#0A3D2E] ring-2 ring-emerald-400' : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Delivery & Shipping Details */}
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-900/10 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0A3D2E]">
                  <Truck className="w-4 h-4 text-emerald-700" />
                  <span>Logistics & Fulfillment</span>
                </div>
                <div className="text-xs text-slate-600 space-y-1">
                  <p className="flex justify-between">
                    <span>Estimated Transit:</span>
                    <strong className="text-slate-800">{product.deliveryOptions.estimatedDays}</strong>
                  </p>
                  <p className="flex justify-between">
                    <span>Inspection Hub Pickup:</span>
                    <strong className="text-emerald-700">
                      {product.deliveryOptions.hubPickupAvailable ? 'Available' : 'Unavailable'}
                    </strong>
                  </p>
                  <p className="flex justify-between">
                    <span>International Courier:</span>
                    <strong className="text-slate-800">
                      {product.deliveryOptions.internationalShipping ? 'Supported Worldwide' : 'Domestic Only'}
                    </strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Pricing, Specs, Seller & Actions */}
            <div className="md:col-span-6 flex flex-col justify-between space-y-5">
              <div>
                {/* Location Tag */}
                <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1">
                  <span>{product.location.flag}</span>
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{product.location.city}, {product.location.country}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-400">Stock: {product.stock} available</span>
                </div>

                {/* Title */}
                <h1 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-3">
                  {product.title}
                </h1>

                {/* Price Bar */}
                <div className="flex items-baseline gap-3 p-3 bg-[#FAF8F5] rounded-xl border border-slate-200 mb-4">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#0A3D2E] tabular-numbers">
                    {currencySymbol}{convertedPrice.toLocaleString()}
                  </span>
                  {convertedOriginalPrice && (
                    <span className="text-sm text-slate-400 line-through tabular-numbers">
                      {currencySymbol}{convertedOriginalPrice.toLocaleString()}
                    </span>
                  )}
                  <span className="text-[11px] font-semibold text-emerald-700 ml-auto bg-emerald-100/60 px-2 py-0.5 rounded-sm">
                    Escrow Protected
                  </span>
                </div>

                {/* Description */}
                <div className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                  <p>{product.description}</p>
                </div>

                {/* Quantity Selector */}
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-semibold text-slate-700">Quantity:</span>
                  <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 text-sm font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <span className="px-3 py-1 text-xs font-bold text-slate-800 tabular-numbers">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 text-sm font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Primary Action Buttons */}
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <button
                    onClick={() => {
                      onAddToCart(product, quantity);
                      onClose();
                    }}
                    className="w-full py-3 px-4 bg-[#0A3D2E] hover:bg-[#104C3B] active:scale-98 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>

                  <button
                    onClick={() => setShowOfferInput(!showOfferInput)}
                    className="w-full py-3 px-4 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-amber-700" />
                    <span>Make an Offer</span>
                  </button>
                </div>

                {/* Make Offer Dropdown */}
                {showOfferInput && (
                  <form onSubmit={handleSendOffer} className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 mb-4 animate-in fade-in">
                    <div className="flex items-center justify-between text-xs font-semibold text-amber-900 mb-1.5">
                      <span>Propose your offer price:</span>
                      <span className="text-amber-700">Seller typically responds in {product.seller.responseTime}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-xs font-bold text-slate-500">
                          {currencySymbol}
                        </span>
                        <input
                          type="number"
                          value={offerAmount}
                          onChange={(e) => setOfferAmount(e.target.value)}
                          placeholder="e.g. 290"
                          className="w-full pl-7 pr-3 py-1.5 text-xs bg-white text-slate-900 rounded-lg border border-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500"
                          required
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send</span>
                      </button>
                    </div>
                    {offerSent && (
                      <p className="text-[11px] font-semibold text-emerald-700 mt-2 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Offer submitted to seller! You will receive an in-app alert when approved.
                      </p>
                    )}
                  </form>
                )}

                {/* Seller Storefront Card (Jiji.ng reference style) */}
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={product.seller.logo}
                        alt={product.seller.storeName}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                      />
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
                          {product.seller.storeName}
                          {product.seller.isSellerVerified && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          )}
                        </h4>
                        <p className="text-[10px] text-slate-500">
                          Member since {product.seller.memberSince} · {product.seller.completedOrders} orders
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="flex items-center gap-1 text-xs font-bold text-slate-800 justify-end">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{product.seller.rating}</span>
                      </div>
                      <span className="text-[10px] text-emerald-700 font-medium">
                        {product.seller.responseTime}
                      </span>
                    </div>
                  </div>

                  {/* Direct Contact Buttons */}
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                    <button
                      onClick={() => setContactRevealed(!contactRevealed)}
                      className="py-1.5 px-2 bg-emerald-50 hover:bg-emerald-100 text-[#0A3D2E] rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-700" />
                      <span>{contactRevealed ? product.seller.phoneContact : 'Show Phone'}</span>
                    </button>

                    <button
                      onClick={() => alert(`Starting encrypted Diaspora Chat with ${product.seller.storeName}`)}
                      className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-slate-600" />
                      <span>Chat Seller</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inspection Report Card (Core Diaspora Mall Differentiator) */}
          {product.inspectionReport && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-emerald-950/5 via-white to-emerald-950/5 border border-emerald-900/20">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-900/10 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#0A3D2E] text-white flex items-center justify-center">
                    <Building2 className="w-4 h-4 text-[#D4AF37]" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#0A3D2E]">
                      Official Hub Inspection Report
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Case #{product.inspectionReport.caseId} · Examined at {product.inspectionReport.hubLocation}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full self-start sm:self-auto">
                  Passed & Certified
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs mb-3">
                <div className="p-2.5 bg-white rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block">Listing Accuracy</span>
                  <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 100% Matches Description
                  </strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block">Condition Grade</span>
                  <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Grade A (Verified)
                  </strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block">Authenticity Check</span>
                  <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Genuine Article Confirmed
                  </strong>
                </div>
                <div className="p-2.5 bg-white rounded-xl border border-slate-200/80">
                  <span className="text-[10px] text-slate-400 block">Packaging Seal</span>
                  <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {product.inspectionReport.checklist.packagingCondition}
                  </strong>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200/60 italic">
                "{product.inspectionReport.checklist.inspectorNotes}" — <strong>{product.inspectionReport.inspectorName}</strong> ({product.inspectionReport.inspectionDate})
              </p>
            </div>
          )}

          {/* Jiji.ng Safety Tips & Buyer Protection Box */}
          <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-3 text-xs text-amber-950">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="font-bold">Diaspora Mall Safety & Fraud Prevention</h4>
              <p className="text-amber-900/90 leading-relaxed">
                Never send money directly into personal bank accounts outside the platform. 
                Always checkout using Diaspora Mall's protected payment gate so your funds remain held until 
                the physical hub inspection passes and delivery is confirmed.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';
import { MapPin, User, ShieldCheck, Bookmark } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: (productId: string, e: React.MouseEvent) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  isBookmarked = false,
  onToggleBookmark,
}) => {
  return (
    <div
      onClick={() => onSelectProduct(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectProduct(product);
        }
      }}
      className="dias-product-card bg-white rounded-2xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-lg transition-all flex flex-col cursor-pointer active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
    >
      {/* Top Image with Seller Tenure Badge & Verified Badge */}
      <div className="relative w-full aspect-[4/3] bg-slate-100 overflow-hidden">
        <img
          src={product.images[0]}
          alt={product.title}
          className="w-full h-full object-cover"
          loading="lazy"
        />

        {/* Floating Seller Tenure Badge */}
        {product.sellerTenure && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-white/95 text-slate-800 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
            <User className="w-2.5 h-2.5 text-slate-600" />
            <span>{product.sellerTenure}</span>
          </div>
        )}

        {/* Top-Right Bookmark Button & Promoted/Inspected Badges */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 items-end z-10">
          {onToggleBookmark && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(product.id, e);
              }}
              className={`p-1.5 rounded-full shadow-md transition-all cursor-pointer backdrop-blur-xs active:scale-90 ${
                isBookmarked 
                  ? 'bg-[#FF6600] text-white' 
                  : 'bg-white/90 text-slate-600 hover:text-[#FF6600]'
              }`}
              title={isBookmarked ? 'Remove from Saved Wishlist' : 'Save to Wishlist'}
              aria-label={isBookmarked ? 'Remove from Saved Wishlist' : 'Save to Wishlist'}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-white text-white' : ''}`} />
            </button>
          )}

          {(product.isPromoted || (product.promotion && !product.promotion.isExpired)) && (
            <div className="flex items-center gap-1 bg-gradient-to-r from-orange-600 to-amber-500 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-full shadow-xs animate-pulse">
              <span className="text-yellow-200 text-[10px]">🔥</span>
              <span>{product.promotion?.type === 'homepage' ? 'Sponsored' : 'Promoted'}</span>
            </div>
          )}
          {product.isInspected && (
            <div className="flex items-center gap-1 bg-[#FF6600] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
              <ShieldCheck className="w-2.5 h-2.5 text-yellow-200" />
              <span>Verified & Inspected</span>
            </div>
          )}
          {product.badgeType === 'verified' && !product.isInspected && (
            <div className="flex items-center gap-1 bg-orange-50 text-orange-700 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs border border-orange-200">
              <ShieldCheck className="w-2.5 h-2.5" />
              <span>Verified ID</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Price & Optional Discount */}
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base font-extrabold text-[#F36B21] tabular-nums tracking-tight">
              {product.priceFormatted || `₦ ${product.price.toLocaleString()}`}
            </span>
          </div>

          {product.discountPercentage && product.originalPriceFormatted && (
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="bg-amber-200 text-red-700 text-[9px] font-extrabold px-1 py-0.2 rounded-xs">
                %{product.discountPercentage}%
              </span>
              <span className="text-[10px] text-slate-400 line-through tabular-nums">
                {product.originalPriceFormatted}
              </span>
            </div>
          )}

          <h3 className="text-xs font-semibold text-slate-900 mt-1 line-clamp-2 leading-snug">
            {product.title}
          </h3>

          <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1.5">
            <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
            <span className="truncate">{product.location.city}</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100">
          <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
            {product.conditionBadge || product.condition}
          </span>

          <div className="flex items-center gap-1">
            {product.badgeType === 'crown' && (
              <span className="text-xs" title="Promoted">👑</span>
            )}
            {product.badgeType === 'diamond' && (
              <span className="text-xs" title="Diamond Seller">💎</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

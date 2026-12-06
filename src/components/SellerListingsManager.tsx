import React, { useState } from 'react';
import { 
  Rocket, 
  Crown, 
  Pause, 
  Play, 
  CheckCircle, 
  CheckCircle2, 
  Clock, 
  Eye, 
  Trash2, 
  Flame, 
  Zap, 
  Sparkles, 
  Receipt, 
  SlidersHorizontal, 
  ArrowUpRight,
  Plus,
  AlertCircle
} from 'lucide-react';
import { Product, SellerSubscription, MonetizationTransaction, PromotionPackage } from '../types';

interface SellerListingsManagerProps {
  products: Product[];
  userId: string;
  subscription: SellerSubscription;
  transactions: MonetizationTransaction[];
  onOpenPromoteModal: (product: Product) => void;
  onOpenPlansModal: () => void;
  onOpenPostAd: () => void;
  onTogglePauseProduct: (productId: string) => void;
  onMarkProductAsSold: (productId: string) => void;
  onDeleteProduct: (productId: string) => void;
}

export const SellerListingsManager: React.FC<SellerListingsManagerProps> = ({
  products,
  subscription,
  transactions,
  onOpenPromoteModal,
  onOpenPlansModal,
  onOpenPostAd,
  onTogglePauseProduct,
  onMarkProductAsSold,
  onDeleteProduct,
}) => {
  const [filterStatus, setFilterStatus] = useState<'all' | 'approved' | 'pending' | 'paused' | 'sold'>('all');
  const [activeSubTab, setActiveSubTab] = useState<'listings' | 'transactions'>('listings');

  // Filter products for this seller (matching 'seller-current-user' or mock products created by current trader)
  const sellerProducts = products.filter(
    p => p.seller.id === 'seller-current-user' || p.seller.storeName === 'Diaspora Trader' || p.seller.storeName === 'My Verified Store'
  );

  const activeCount = sellerProducts.filter(p => p.status === 'approved' || !p.status).length;
  const pendingCount = sellerProducts.filter(p => p.status === 'pending').length;
  const pausedCount = sellerProducts.filter(p => p.status === 'paused').length;
  const soldCount = sellerProducts.filter(p => p.status === 'sold').length;

  const filteredProducts = sellerProducts.filter((p) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'approved') return p.status === 'approved' || !p.status;
    return p.status === filterStatus;
  });

  const totalViews = sellerProducts.reduce((acc, curr) => acc + (curr.viewsCount || 0), 0);
  const totalLikes = sellerProducts.reduce((acc, curr) => acc + (curr.likesCount || 0), 0);

  const isLimitReached = activeCount >= subscription.listingLimit;

  return (
    <div className="space-y-4">
      {/* Monetization & Subscription Status Header */}
      <div className="p-4 bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl text-white shadow-md space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-[#FF6600]">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-extrabold text-white">{subscription.name}</h4>
                <span className="text-[10px] bg-orange-500 text-white font-bold px-2 py-0.5 rounded-full uppercase">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-slate-300">Renews on {subscription.renewalDate}</p>
            </div>
          </div>

          <button
            onClick={onOpenPlansModal}
            className="px-3.5 py-1.5 bg-[#FF6600] hover:bg-[#E05A00] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Manage / Upgrade Plan</span>
          </button>
        </div>

        {/* Meters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 text-xs">
          <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Listing Capacity</span>
            <div className="text-sm font-black text-white mt-0.5">
              {activeCount} / {subscription.listingLimit >= 999 ? '∞' : subscription.listingLimit}
            </div>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div 
                className={`h-full rounded-full ${isLimitReached ? 'bg-red-500' : 'bg-[#FF6600]'}`}
                style={{ width: `${Math.min(100, (activeCount / (subscription.listingLimit || 1)) * 100)}%` }}
              />
            </div>
          </div>

          <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Free Boost Credits</span>
            <div className="text-sm font-black text-amber-400 mt-0.5 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 fill-amber-400" />
              <span>{subscription.boostsRemaining} Available</span>
            </div>
            <p className="text-[9px] text-slate-400 mt-1">Refreshes monthly</p>
          </div>

          <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Total Listing Views</span>
            <div className="text-sm font-black text-white mt-0.5">{totalViews}</div>
            <p className="text-[9px] text-emerald-400 mt-1">Real buyer impressions</p>
          </div>

          <div className="p-2.5 bg-slate-800/80 rounded-xl border border-slate-700">
            <span className="text-[10px] text-slate-400 block">Saved In Wishlists</span>
            <div className="text-sm font-black text-white mt-0.5">{totalLikes}</div>
            <p className="text-[9px] text-slate-400 mt-1">High purchase intent</p>
          </div>
        </div>
      </div>

      {/* Tabs between Listings and Transaction History */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('listings')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              activeSubTab === 'listings'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-slate-100'
            }`}
          >
            My Listings ({sellerProducts.length})
          </button>
          <button
            onClick={() => setActiveSubTab('transactions')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'transactions'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 bg-slate-100'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Invoices & Billing ({transactions.length})</span>
          </button>
        </div>

        {activeSubTab === 'listings' && (
          <button
            onClick={onOpenPostAd}
            className="px-3 py-1.5 bg-[#FF6600] hover:bg-[#E05A00] text-white text-xs font-bold rounded-xl flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post Free Ad</span>
          </button>
        )}
      </div>

      {activeSubTab === 'listings' ? (
        <div className="space-y-3">
          {/* Status Filter Badges */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'all', label: `All (${sellerProducts.length})` },
              { id: 'approved', label: `Active (${activeCount})` },
              { id: 'pending', label: `Pending Review (${pendingCount})` },
              { id: 'paused', label: `Paused (${pausedCount})` },
              { id: 'sold', label: `Sold (${soldCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterStatus(tab.id as any)}
                className={`px-2.5 py-1 rounded-lg font-bold shrink-0 transition-colors cursor-pointer ${
                  filterStatus === tab.id
                    ? 'bg-orange-100 text-[#FF6600] border border-orange-200'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Listings List */}
          {filteredProducts.length === 0 ? (
            <div className="py-12 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
              <Clock className="w-8 h-8 text-slate-400 mx-auto" />
              <h5 className="font-bold text-slate-800 text-xs">No listings found in this filter</h5>
              <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
                Post your first free diaspora product to start receiving inquiries and orders.
              </p>
              <button
                onClick={onOpenPostAd}
                className="mt-2 px-4 py-2 bg-[#FF6600] text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Post an Ad Now
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((prod) => {
                const isPromoted = prod.promotion && !prod.promotion.isExpired;
                const status = prod.status || 'approved';

                return (
                  <div
                    key={prod.id}
                    className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={prod.images[0]}
                        alt={prod.title}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Status Pill */}
                          <span
                            className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase ${
                              status === 'approved'
                                ? 'bg-emerald-100 text-emerald-800'
                                : status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : status === 'paused'
                                ? 'bg-slate-100 text-slate-700'
                                : status === 'sold'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {status === 'approved' ? 'Active' : status}
                          </span>

                          {/* Promotion Pill */}
                          {isPromoted ? (
                            <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white flex items-center gap-1 shadow-2xs">
                              <Flame className="w-2.5 h-2.5 fill-white" />
                              <span>{prod.promotion?.packageTitle || 'Promoted'}</span>
                            </span>
                          ) : (
                            <span className="text-[9px] font-medium text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">
                              Organic Listing (Free)
                            </span>
                          )}
                        </div>

                        <h5 className="font-bold text-slate-900 text-xs mt-1 truncate">{prod.title}</h5>
                        <p className="text-[#FF6600] font-black text-xs mt-0.5">
                          {prod.priceFormatted || `₦ ${prod.price.toLocaleString()}`}
                        </p>

                        <div className="flex items-center gap-3 text-[10px] text-slate-500 mt-1">
                          <span className="flex items-center gap-1">
                            <Eye className="w-3 h-3 text-slate-400" />
                            <span>{prod.viewsCount || 0} views</span>
                          </span>
                          {prod.promotion?.expiresAt && (
                            <span className="text-amber-700 font-semibold">
                              Expires: {new Date(prod.promotion.expiresAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Action Bar */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        {status === 'approved' && (
                          <button
                            onClick={() => onTogglePauseProduct(prod.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                            title="Temporarily hide from buyers"
                          >
                            <Pause className="w-3 h-3 text-slate-500" />
                            <span>Pause</span>
                          </button>
                        )}

                        {status === 'paused' && (
                          <button
                            onClick={() => onTogglePauseProduct(prod.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                            title="Unhide listing"
                          >
                            <Play className="w-3 h-3 text-emerald-600" />
                            <span>Resume</span>
                          </button>
                        )}

                        {status !== 'sold' && (
                          <button
                            onClick={() => onMarkProductAsSold(prod.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                            title="Mark as sold out"
                          >
                            <CheckCircle className="w-3 h-3 text-blue-600" />
                            <span>Mark Sold</span>
                          </button>
                        )}

                        <button
                          onClick={() => onDeleteProduct(prod.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete Listing"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Promote CTA */}
                      {status === 'approved' && (
                        <button
                          onClick={() => onOpenPromoteModal(prod)}
                          className="px-3.5 py-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer active:scale-95"
                        >
                          <Rocket className="w-3.5 h-3.5" />
                          <span>{isPromoted ? 'Extend Promotion' : 'Promote Ad'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Transactions & Invoices Tab */
        <div className="space-y-3">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center justify-between">
            <span>Verified Idempotent Accounting & Tax Invoices</span>
            <span className="text-[10px] text-slate-400">Auditable Log</span>
          </div>

          <div className="space-y-2">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{tx.description}</span>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.2 rounded-full uppercase">
                      {tx.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Invoice: <span className="font-mono font-semibold text-slate-700">{tx.invoiceNumber}</span> · {tx.timestamp}
                  </p>
                </div>

                <div className="text-right">
                  <span className="text-sm font-extrabold text-slate-900 block">
                    {tx.amount === 0 ? 'FREE' : `${tx.currency} ${tx.amount.toLocaleString()}`}
                  </span>
                  <span className="text-[10px] text-slate-400 capitalize">{tx.type}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

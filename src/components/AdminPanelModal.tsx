import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  AlertCircle, 
  DollarSign, 
  Layers, 
  Rocket, 
  Image as ImageIcon, 
  Receipt, 
  Edit2, 
  Save, 
  Plus, 
  Play, 
  Pause,
  ExternalLink,
  TrendingUp
} from 'lucide-react';
import { 
  Product, 
  SellerPlanConfig, 
  PromotionPackage, 
  AdBannerCampaign, 
  MonetizationTransaction 
} from '../types';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onApproveProduct: (productId: string) => void;
  onRejectProduct: (productId: string) => void;
  isAdmin: boolean;
  onToggleAdmin: () => void;
  sellerPlans: SellerPlanConfig[];
  onUpdateSellerPlans: (plans: SellerPlanConfig[]) => void;
  promotionPackages: PromotionPackage[];
  onUpdatePromotionPackages: (packages: PromotionPackage[]) => void;
  adCampaigns: AdBannerCampaign[];
  onUpdateAdCampaigns: (campaigns: AdBannerCampaign[]) => void;
  transactions: MonetizationTransaction[];
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  products,
  onApproveProduct,
  onRejectProduct,
  isAdmin,
  onToggleAdmin,
  sellerPlans,
  onUpdateSellerPlans,
  promotionPackages,
  onUpdatePromotionPackages,
  adCampaigns,
  onUpdateAdCampaigns,
  transactions,
}) => {
  const [activeTab, setActiveTab] = useState<'queue' | 'plans' | 'promotions' | 'ads' | 'revenue'>('queue');
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [planForm, setPlanForm] = useState<{ priceMonthly: number; listingLimit: number; monthlyBoosts: number }>({
    priceMonthly: 0,
    listingLimit: 0,
    monthlyBoosts: 0,
  });

  const [editingPromoId, setEditingPromoId] = useState<string | null>(null);
  const [promoForm, setPromoForm] = useState<{ price: number; durationDays: number }>({
    price: 0,
    durationDays: 0,
  });

  // New Ad Banner form state
  const [isAddingAd, setIsAddingAd] = useState<boolean>(false);
  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdAdvertiser, setNewAdAdvertiser] = useState('');
  const [newAdImage, setNewAdImage] = useState('https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800');
  const [newAdUrl, setNewAdUrl] = useState('https://example.com/diaspora-partner');

  if (!isOpen) return null;

  const pendingProducts = products.filter(p => p.status === 'pending');

  // Revenue computations
  const totalRevenue = transactions.reduce((acc, curr) => acc + (curr.amount || 0), 0);
  const promoRevenue = transactions.filter(t => t.type === 'promotion').reduce((acc, curr) => acc + curr.amount, 0);
  const subRevenue = transactions.filter(t => t.type === 'subscription').reduce((acc, curr) => acc + curr.amount, 0);

  // Plan editing handlers
  const startEditPlan = (plan: SellerPlanConfig) => {
    setEditingPlanId(plan.id);
    setPlanForm({
      priceMonthly: plan.priceMonthly,
      listingLimit: plan.listingLimit,
      monthlyBoosts: plan.monthlyBoosts,
    });
  };

  const saveEditPlan = (planId: string) => {
    const updated = sellerPlans.map(p => 
      p.id === planId 
        ? { ...p, priceMonthly: planForm.priceMonthly, listingLimit: planForm.listingLimit, monthlyBoosts: planForm.monthlyBoosts }
        : p
    );
    onUpdateSellerPlans(updated);
    setEditingPlanId(null);
  };

  // Promo editing handlers
  const startEditPromo = (pkg: PromotionPackage) => {
    setEditingPromoId(pkg.id);
    setPromoForm({
      price: pkg.price,
      durationDays: pkg.durationDays,
    });
  };

  const saveEditPromo = (pkgId: string) => {
    const updated = promotionPackages.map(pkg => 
      pkg.id === pkgId 
        ? { ...pkg, price: promoForm.price, durationDays: promoForm.durationDays }
        : pkg
    );
    onUpdatePromotionPackages(updated);
    setEditingPromoId(null);
  };

  // Ad Banner handlers
  const toggleAdStatus = (adId: string) => {
    const updated = adCampaigns.map(ad => 
      ad.id === adId 
        ? { ...ad, status: ad.status === 'active' ? ('paused' as const) : ('active' as const) }
        : ad
    );
    onUpdateAdCampaigns(updated);
  };

  const handleCreateAd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdTitle.trim() || !newAdAdvertiser.trim()) return;

    const newCampaign: AdBannerCampaign = {
      id: `ad-${Date.now()}`,
      title: newAdTitle.trim(),
      advertiserName: newAdAdvertiser.trim(),
      imageUrl: newAdImage.trim(),
      targetUrl: newAdUrl.trim(),
      placement: 'homepage_banner',
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'active',
      impressions: 1,
      clicks: 0,
    };

    onUpdateAdCampaigns([newCampaign, ...adCampaigns]);
    setIsAddingAd(false);
    setNewAdTitle('');
    setNewAdAdvertiser('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-[#FF6600]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Admin Management & Monetization Center</h3>
              <p className="text-[11px] text-slate-400">Configure marketplace plans, promotions, banner ads, and review listings</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Admin Role Status Bar */}
        <div className="px-6 py-2.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${isAdmin ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
            <span className="font-bold text-slate-800">
              Admin Privilege: {isAdmin ? 'Active (Full Privileges)' : 'Standard User (Read-Only Mode)'}
            </span>
          </div>
          <button
            onClick={onToggleAdmin}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg text-[11px] cursor-pointer"
          >
            {isAdmin ? 'Switch to Standard User' : 'Enable Admin Privileges'}
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-6 pt-3 bg-white border-b border-slate-200 flex items-center gap-2 overflow-x-auto text-xs">
          <button
            onClick={() => setActiveTab('queue')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'queue'
                ? 'border-[#FF6600] text-[#FF6600]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Pending Ads ({pendingProducts.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('plans')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'plans'
                ? 'border-[#FF6600] text-[#FF6600]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Seller Plans ({sellerPlans.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('promotions')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'promotions'
                ? 'border-[#FF6600] text-[#FF6600]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Rocket className="w-4 h-4" />
            <span>Promotions ({promotionPackages.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('ads')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'ads'
                ? 'border-[#FF6600] text-[#FF6600]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>Ad Banners ({adCampaigns.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('revenue')}
            className={`pb-2.5 px-3 font-bold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'revenue'
                ? 'border-[#FF6600] text-[#FF6600]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Revenue & Transactions</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs">
          {!isAdmin ? (
            <div className="py-12 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <h4 className="font-bold text-slate-900 text-sm">Administrator Access Required</h4>
              <p className="text-slate-500 text-xs max-w-xs mx-auto">
                Please click "Enable Admin Privileges" above to view and configure marketplace monetization.
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: PENDING ADS QUEUE */}
              {activeTab === 'queue' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      <span>Pending Ads Review Queue ({pendingProducts.length})</span>
                    </h4>
                    <span className="text-[10px] bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full font-bold">
                      Pre-Publication Moderation
                    </span>
                  </div>

                  {pendingProducts.length === 0 ? (
                    <div className="py-12 text-center text-slate-400 space-y-1">
                      <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-1" />
                      <p className="font-bold text-slate-800">All caught up!</p>
                      <p className="text-[11px] text-slate-500">No pending ads waiting for moderation review.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {pendingProducts.map((prod) => (
                        <div key={prod.id} className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-3">
                          <div className="flex items-start gap-3">
                            <img src={prod.images[0]} alt="" className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0" />
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-slate-900 truncate text-xs">{prod.title}</h5>
                              <p className="text-[#FF6600] font-black mt-0.5">{prod.priceFormatted || `₦ ${prod.price.toLocaleString()}`}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5">Seller: {prod.seller.storeName} · {prod.location.city}</p>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                            {prod.description}
                          </p>

                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <button
                              onClick={() => onApproveProduct(prod.id)}
                              className="py-2 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Approve (Publish Live)</span>
                            </button>
                            <button
                              onClick={() => onRejectProduct(prod.id)}
                              className="py-2 bg-red-100 hover:bg-red-200 text-red-700 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Reject Ad</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: SELLER PLANS */}
              {activeTab === 'plans' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div>
                      <h4 className="font-bold text-slate-900">Seller Subscription Tier Configuration</h4>
                      <p className="text-[11px] text-slate-500">Configure prices, listing allowances, and monthly boost allocations</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {sellerPlans.map((plan) => {
                      const isEditing = editingPlanId === plan.id;

                      return (
                        <div key={plan.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase">{plan.badge}</span>
                              <h5 className="font-extrabold text-slate-900 text-sm">{plan.name}</h5>
                            </div>
                            {!isEditing ? (
                              <button
                                onClick={() => startEditPlan(plan)}
                                className="p-1.5 text-slate-500 hover:text-[#FF6600] hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Plan Limits"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => saveEditPlan(plan.id)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-1">Monthly Price (₦)</label>
                                <input
                                  type="number"
                                  value={planForm.priceMonthly}
                                  onChange={(e) => setPlanForm({ ...planForm, priceMonthly: Number(e.target.value) })}
                                  className="w-full p-2 bg-white rounded-lg border border-slate-300 text-slate-900 font-bold"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Listing Limit</label>
                                  <input
                                    type="number"
                                    value={planForm.listingLimit}
                                    onChange={(e) => setPlanForm({ ...planForm, listingLimit: Number(e.target.value) })}
                                    className="w-full p-2 bg-white rounded-lg border border-slate-300 text-slate-900 font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Monthly Boosts</label>
                                  <input
                                    type="number"
                                    value={planForm.monthlyBoosts}
                                    onChange={(e) => setPlanForm({ ...planForm, monthlyBoosts: Number(e.target.value) })}
                                    className="w-full p-2 bg-white rounded-lg border border-slate-300 text-slate-900 font-bold"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 block">Monthly Price</span>
                                <span className="font-extrabold text-[#FF6600]">
                                  {plan.priceMonthly === 0 ? 'FREE' : `₦ ${plan.priceMonthly.toLocaleString()}`}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">Listing Limit</span>
                                <span className="font-extrabold text-slate-800">
                                  {plan.listingLimit >= 999 ? 'Unlimited' : plan.listingLimit}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">Boosts</span>
                                <span className="font-extrabold text-amber-600">{plan.monthlyBoosts} / mo</span>
                              </div>
                            </div>
                          )}

                          <div className="space-y-1 text-[11px] text-slate-600">
                            {plan.features.slice(0, 3).map((feat, idx) => (
                              <div key={idx} className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                <span className="truncate">{feat}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 3: PROMOTION PACKAGES */}
              {activeTab === 'promotions' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div>
                      <h4 className="font-bold text-slate-900">Paid Listing Promotion Packages</h4>
                      <p className="text-[11px] text-slate-500">Configure prices and placement duration for Boost, Top, Featured, and Homepage spots</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {promotionPackages.map((pkg) => {
                      const isEditing = editingPromoId === pkg.id;

                      return (
                        <div key={pkg.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-[10px] font-bold text-orange-600 uppercase tracking-wider">{pkg.badgeLabel}</span>
                              <h5 className="font-extrabold text-slate-900 text-sm">{pkg.title}</h5>
                            </div>
                            {!isEditing ? (
                              <button
                                onClick={() => startEditPromo(pkg)}
                                className="p-1.5 text-slate-500 hover:text-[#FF6600] hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Package"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                            ) : (
                              <button
                                onClick={() => saveEditPromo(pkg.id)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                            )}
                          </div>

                          {isEditing ? (
                            <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Price (₦)</label>
                                  <input
                                    type="number"
                                    value={promoForm.price}
                                    onChange={(e) => setPromoForm({ ...promoForm, price: Number(e.target.value) })}
                                    className="w-full p-2 bg-white rounded-lg border border-slate-300 text-slate-900 font-bold"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Duration (Days)</label>
                                  <input
                                    type="number"
                                    value={promoForm.durationDays}
                                    onChange={(e) => setPromoForm({ ...promoForm, durationDays: Number(e.target.value) })}
                                    className="w-full p-2 bg-white rounded-lg border border-slate-300 text-slate-900 font-bold"
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 block">Standard Fee</span>
                                <span className="font-extrabold text-[#FF6600] text-sm">₦ {pkg.price.toLocaleString()}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-[10px] text-slate-500 block">Placement Duration</span>
                                <span className="font-extrabold text-slate-800">{pkg.durationDays} Days</span>
                              </div>
                            </div>
                          )}

                          <p className="text-[11px] text-slate-500">{pkg.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: AD BANNERS */}
              {activeTab === 'ads' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div>
                      <h4 className="font-bold text-slate-900">Third-Party Sponsored Ad Campaigns</h4>
                      <p className="text-[11px] text-slate-500">Manage affiliate logistics, banking & enterprise diaspora display banners</p>
                    </div>
                    <button
                      onClick={() => setIsAddingAd(!isAddingAd)}
                      className="px-3 py-1.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAddingAd ? 'Cancel' : 'Add Campaign'}</span>
                    </button>
                  </div>

                  {/* Add Ad Campaign Form */}
                  {isAddingAd && (
                    <form onSubmit={handleCreateAd} className="p-4 bg-orange-50/50 rounded-2xl border border-orange-200 space-y-3">
                      <h5 className="font-bold text-slate-900 text-xs">Create New Sponsored Banner</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">Campaign Headline</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. AfriCargo Express Flights"
                            value={newAdTitle}
                            onChange={(e) => setNewAdTitle(e.target.value)}
                            className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">Advertiser Company</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. AfriCargo Logistics Ltd"
                            value={newAdAdvertiser}
                            onChange={(e) => setNewAdAdvertiser(e.target.value)}
                            className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">Banner Image URL</label>
                          <input
                            type="text"
                            required
                            value={newAdImage}
                            onChange={(e) => setNewAdImage(e.target.value)}
                            className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">Target Destination URL</label>
                          <input
                            type="text"
                            required
                            value={newAdUrl}
                            onChange={(e) => setNewAdUrl(e.target.value)}
                            className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs font-mono"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-[#FF6600] text-white font-bold rounded-xl text-xs hover:bg-[#E05A00] cursor-pointer shadow-xs"
                      >
                        Launch Sponsored Campaign
                      </button>
                    </form>
                  )}

                  <div className="space-y-3">
                    {adCampaigns.map((ad) => (
                      <div key={ad.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center gap-4">
                        <img src={ad.imageUrl} alt="" className="w-full sm:w-28 h-20 rounded-xl object-cover border border-slate-200 shrink-0" />
                        
                        <div className="flex-1 min-w-0 space-y-1 w-full text-left">
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-extrabold px-2 py-0.2 rounded-full uppercase ${
                              ad.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                            }`}>
                              {ad.status}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold uppercase">{ad.placement}</span>
                          </div>

                          <h5 className="font-extrabold text-slate-900 text-xs truncate">{ad.title}</h5>
                          <p className="text-[11px] text-slate-500">Advertiser: <strong className="text-slate-700">{ad.advertiserName}</strong></p>

                          <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                            <span>👀 {ad.impressions.toLocaleString()} views</span>
                            <span>🖱️ {ad.clicks.toLocaleString()} clicks</span>
                            <span className="text-emerald-700 font-bold">
                              CTR: {ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : 0}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => toggleAdStatus(ad.id)}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 cursor-pointer ${
                              ad.status === 'active'
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                            }`}
                          >
                            {ad.status === 'active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            <span>{ad.status === 'active' ? 'Pause Ad' : 'Resume'}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: REVENUE & TRANSACTIONS */}
              {activeTab === 'revenue' && (
                <div className="space-y-4">
                  {/* Revenue Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl shadow-sm">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wider">Total Platform Revenue</span>
                      <div className="text-xl font-black text-amber-400 mt-1">
                        ₦ {totalRevenue.toLocaleString()}
                      </div>
                      <p className="text-[10px] text-slate-300 mt-1">Verified gross marketplace earnings</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Listing Promotions</span>
                      <div className="text-lg font-black text-[#FF6600] mt-1">
                        ₦ {promoRevenue.toLocaleString()}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">Boost, Top & Featured placements</p>
                    </div>

                    <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-2xs">
                      <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">Seller Subscriptions</span>
                      <div className="text-lg font-black text-emerald-700 mt-1">
                        ₦ {subRevenue.toLocaleString()}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">Starter, Business & VIP tiers</p>
                    </div>
                  </div>

                  {/* Audit Log Table */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between pb-1">
                      <h4 className="font-bold text-slate-900">Auditable Transaction History ({transactions.length})</h4>
                      <span className="text-[10px] text-slate-400">Idempotent record log</span>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-2xs">
                      {transactions.map((tx) => (
                        <div key={tx.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{tx.description}</span>
                              <span className="text-[9px] font-extrabold uppercase px-2 py-0.2 bg-emerald-100 text-emerald-800 rounded-full">
                                {tx.status}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 font-mono">
                              Invoice: {tx.invoiceNumber} · {tx.timestamp} · ID: {tx.id}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-sm font-black text-slate-900 block">
                              ₦ {tx.amount.toLocaleString()}
                            </span>
                            <span className="text-[10px] text-slate-400 capitalize">{tx.type}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

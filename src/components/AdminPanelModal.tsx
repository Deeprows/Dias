import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Building2,
  Banknote,
  Wallet,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Layers,
  Rocket,
  Image as ImageIcon,
  Edit2,
  Save,
  Plus,
  Play,
  Pause,
  TrendingUp,
  Search,
  MapPin,
  Eye,
  MousePointerClick,
} from 'lucide-react';
import type { ManualPaymentRequest, SellerVerificationSubmission } from '../lib/marketplace';
import { diasApiUrl } from '../lib/api';
import {
  Product,
  SellerPlanConfig,
  PromotionPackage,
  AdBannerCampaign,
  MonetizationTransaction,
  DiasDealFeeConfig,
} from '../types';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onApproveProduct: (productId: string) => void;
  onRejectProduct: (productId: string) => void;
  isAdmin: boolean;
  sellerPlans: SellerPlanConfig[];
  onUpdateSellerPlans: (plans: SellerPlanConfig[]) => void;
  promotionPackages: PromotionPackage[];
  onUpdatePromotionPackages: (packages: PromotionPackage[]) => void;
  diasDealFees: DiasDealFeeConfig;
  onUpdateDiasDealFees: (fees: DiasDealFeeConfig) => void;
  diasDealRevenue: { serviceFeeMinor: number; paidCheckouts: number } | null;
  adCampaigns: AdBannerCampaign[];
  onUpdateAdCampaigns: (campaigns: AdBannerCampaign[]) => void;
  transactions: MonetizationTransaction[];
  paymentRequests: ManualPaymentRequest[];
  sellerVerifications: SellerVerificationSubmission[];
  onReviewSellerVerification: (submission: SellerVerificationSubmission, decision: 'approved' | 'rejected') => void;
  onReviewPaymentRequest: (request: ManualPaymentRequest, status: 'approved' | 'rejected') => void;
  orderDisputes: any[];
  onReviewOrderDispute: (disputeId: string, status: 'reviewing' | 'resolved_buyer' | 'resolved_seller') => void;
  sellerPayouts: any[];
  onReviewSellerPayout: (payoutId: string, action: 'approve' | 'reject' | 'finalize' | 'verify', value?: string) => void;
}

type AdminTab = 'queue' | 'verification' | 'payments' | 'disputes' | 'payouts' | 'plans' | 'promotions' | 'fees' | 'ads' | 'revenue';

const inputCls =
  'w-full px-3 py-2.5 bg-white rounded-xl border border-slate-300 text-slate-900 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#FF6600] focus:border-transparent';
const labelCls = 'block text-xs font-bold text-slate-600 mb-1.5';
const cardCls = 'bg-white rounded-2xl border border-slate-200 shadow-[0_2px_8px_rgba(15,23,42,0.05)]';

const SectionHeader: React.FC<{
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}> = ({ icon, title, subtitle, right }) => (
  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
    <div className="flex items-center gap-2.5 min-w-0">
      {icon}
      <div className="min-w-0">
        <h4 className="font-bold text-slate-900 text-base">{title}</h4>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
    {right}
  </div>
);

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  products,
  onApproveProduct,
  onRejectProduct,
  isAdmin,
  sellerPlans,
  onUpdateSellerPlans,
  promotionPackages,
  onUpdatePromotionPackages,
  diasDealFees,
  onUpdateDiasDealFees,
  diasDealRevenue,
  adCampaigns,
  onUpdateAdCampaigns,
  transactions,
  paymentRequests,
  sellerVerifications,
  onReviewSellerVerification,
  onReviewPaymentRequest,
  orderDisputes,
  onReviewOrderDispute,
  sellerPayouts,
  onReviewSellerPayout,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('queue');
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
  const [feeForm, setFeeForm] = useState<DiasDealFeeConfig>(diasDealFees);
  useEffect(() => setFeeForm(diasDealFees), [diasDealFees]);

  // Moderation queue helpers
  const [queueSearch, setQueueSearch] = useState('');
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [confirmApproveAll, setConfirmApproveAll] = useState(false);

  // New Ad Banner form state
  const [isAddingAd, setIsAddingAd] = useState<boolean>(false);
  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdAdvertiser, setNewAdAdvertiser] = useState('');
  const [newAdImage, setNewAdImage] = useState('https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800');
  const [newAdUrl, setNewAdUrl] = useState('https://example.com/diaspora-partner');

  const tabRefs = useRef<Partial<Record<AdminTab, HTMLButtonElement | null>>>({});

  // Esc closes the panel and the page behind it stops scrolling while it is open
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  // Keep the selected tab visible in the scrollable tab strip
  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [activeTab, isOpen]);

  const pendingProducts = products.filter((p) => p.status === 'pending');

  const filteredPending = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    if (!q) return pendingProducts;
    return pendingProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.seller.storeName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [pendingProducts, queueSearch]);

  if (!isOpen) return null;

  // Revenue computations
  const promoRevenue = transactions.filter((t) => t.type === 'promotion').reduce((acc, curr) => acc + curr.amount, 0);
  const subRevenue = transactions.filter((t) => t.type === 'subscription').reduce((acc, curr) => acc + curr.amount, 0);
  const diasDealFeeRevenue = Number(diasDealRevenue?.serviceFeeMinor || 0) / 100;
  const totalRevenue = transactions.reduce((acc, curr) => acc + (curr.amount || 0), 0) + diasDealFeeRevenue;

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
    const updated = sellerPlans.map((p) =>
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
    setPromoForm({ price: pkg.price, durationDays: pkg.durationDays });
  };

  const saveEditPromo = (pkgId: string) => {
    const updated = promotionPackages.map((pkg) =>
      pkg.id === pkgId ? { ...pkg, price: promoForm.price, durationDays: promoForm.durationDays } : pkg
    );
    onUpdatePromotionPackages(updated);
    setEditingPromoId(null);
  };

  // Ad Banner handlers
  const toggleAdStatus = (adId: string) => {
    const updated = adCampaigns.map((ad) =>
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

  const handleApproveAll = () => {
    filteredPending.forEach((p) => onApproveProduct(p.id));
    setConfirmApproveAll(false);
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'queue', label: `Pending Ads (${pendingProducts.length})`, icon: <Clock className="w-5 h-5" /> },
    { id: 'verification', label: `Seller Verification (${sellerVerifications.length})`, icon: <ShieldCheck className="w-5 h-5" /> },
    { id: 'payments', label: `Bank Transfers (${paymentRequests.filter((item) => item.status === 'pending').length})`, icon: <Building2 className="w-5 h-5" /> },
    { id: 'disputes', label: `Order Disputes (${orderDisputes.filter((item) => ['pending','reviewing'].includes(item.status)).length})`, icon: <AlertCircle className="w-5 h-5" /> },
    { id: 'payouts', label: `Seller Payouts (${sellerPayouts.filter((item) => ['pending','otp','processing'].includes(item.status)).length})`, icon: <Banknote className="w-5 h-5" /> },
    { id: 'plans', label: `Seller Plans (${sellerPlans.length})`, icon: <Layers className="w-5 h-5" /> },
    { id: 'promotions', label: `Promotions (${promotionPackages.length})`, icon: <Rocket className="w-5 h-5" /> },
    { id: 'fees', label: 'Dias Deal Fees', icon: <Banknote className="w-5 h-5" /> },
    { id: 'ads', label: `Ad Banners (${adCampaigns.length})`, icon: <ImageIcon className="w-5 h-5" /> },
    { id: 'revenue', label: 'Revenue & Transactions', icon: <TrendingUp className="w-5 h-5" /> },
  ];

  const EditSaveButton: React.FC<{ editing: boolean; onEdit: () => void; onSave: () => void; title: string }> = ({
    editing,
    onEdit,
    onSave,
    title,
  }) =>
    !editing ? (
      <button
        onClick={onEdit}
        className="p-2 text-slate-500 hover:text-[#FF6600] hover:bg-orange-50 rounded-xl transition-colors cursor-pointer"
        title={title}
        aria-label={title}
      >
        <Edit2 className="w-4 h-4" />
      </button>
    ) : (
      <button
        onClick={onSave}
        className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>Save</span>
      </button>
    );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-white sm:rounded-3xl rounded-t-3xl shadow-2xl overflow-hidden max-h-[94vh] sm:max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Admin Management and Monetization Center"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-5 bg-slate-900 text-white shrink-0">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-orange-950/70 border border-orange-900/60 flex items-center justify-center text-[#FF6600] shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg sm:text-xl font-bold leading-tight">Admin Management & Monetization Center</h3>
              <p className="text-sm text-slate-400 mt-0.5">
                Configure marketplace plans, promotions, banner ads, and review listings
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close admin panel"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Admin Role Status Bar */}
        <div className="px-5 sm:px-6 py-3.5 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-3.5 h-3.5 rounded-full shrink-0 ${isAdmin ? 'bg-emerald-500' : 'bg-slate-400'}`}
            ></span>
            <span className="font-bold text-slate-800 text-sm sm:text-base truncate">
              Admin Privilege: {isAdmin ? 'Active (Full Privileges)' : 'Standard User (Read-Only Mode)'}
            </span>
          </div>

        </div>

        {/* Navigation Tabs */}
        <div className="relative bg-white border-b border-slate-200 shrink-0">
          <div
            role="tablist"
            className="px-3 sm:px-5 flex items-center gap-1 overflow-x-auto no-scrollbar"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-4 text-[15px] font-semibold border-b-[3px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#FF6600] text-[#FF6600]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
          {/* edge fade hinting that the tab strip scrolls */}
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent" />
        </div>

        {/* Tab Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-sm bg-white">
          {!isAdmin ? (
            <div className="py-14 text-center space-y-2">
              <AlertCircle className="w-12 h-12 text-amber-500 mx-auto" />
              <h4 className="font-bold text-slate-900 text-base">Administrator Access Required</h4>
              <p className="text-slate-500 text-sm max-w-xs mx-auto">
                Sign in with an administrator account to manage marketplace operations.
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: PENDING ADS QUEUE */}
              {activeTab === 'queue' && (
                <div className="space-y-4">
                  <SectionHeader
                    icon={<Clock className="w-5 h-5 text-[#FF6600] shrink-0" />}
                    title={`Pending Ads Review Queue (${pendingProducts.length})`}
                    right={
                      <span className="hidden sm:inline-block text-sm bg-amber-100 text-amber-800 px-4 py-1.5 rounded-full font-bold whitespace-nowrap">
                        Pre-Publication Moderation
                      </span>
                    }
                  />

                  {pendingProducts.length === 0 ? (
                    <div className="py-14 text-center space-y-1.5">
                      <div className="w-14 h-14 rounded-full border-[3px] border-emerald-500 flex items-center justify-center mx-auto mb-3">
                        <CheckCircle2 className="w-7 h-7 text-emerald-500" strokeWidth={3} />
                      </div>
                      <p className="font-bold text-slate-900 text-base">All caught up!</p>
                      <p className="text-sm text-slate-500">No pending ads waiting for moderation review.</p>
                    </div>
                  ) : (
                    <>
                      {/* Search + bulk approve */}
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={queueSearch}
                            onChange={(e) => setQueueSearch(e.target.value)}
                            placeholder="Search by title, seller or category..."
                            className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6600] focus:bg-white"
                          />
                        </div>
                        {filteredPending.length > 1 &&
                          (confirmApproveAll ? (
                            <div className="flex gap-2">
                              <button
                                onClick={handleApproveAll}
                                className="px-4 py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white text-sm font-bold rounded-xl cursor-pointer"
                              >
                                Confirm approve {filteredPending.length}
                              </button>
                              <button
                                onClick={() => setConfirmApproveAll(false)}
                                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold rounded-xl cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmApproveAll(true)}
                              className="px-4 py-2.5 bg-orange-50 hover:bg-orange-100 text-[#FF6600] border border-orange-200 text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Approve all ({filteredPending.length})
                            </button>
                          ))}
                      </div>

                      {filteredPending.length === 0 ? (
                        <p className="py-10 text-center text-slate-500 text-sm">No pending ads match your search.</p>
                      ) : (
                        <div className="space-y-3.5">
                          {filteredPending.map((prod) => (
                            <div key={prod.id} className={`${cardCls} p-4 space-y-3.5`}>
                              <div className="flex items-start gap-3.5">
                                <img
                                  src={prod.images[0]}
                                  alt=""
                                  className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                                />
                                <div className="flex-1 min-w-0">
                                  <h5 className="font-bold text-slate-900 text-base leading-snug line-clamp-2">
                                    {prod.title}
                                  </h5>
                                  <p className="text-[#FF6600] font-extrabold text-base mt-0.5">
                                    {prod.priceFormatted || `₦ ${prod.price.toLocaleString()}`}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                                      {prod.seller.storeName}
                                      {prod.seller.isIdentityVerified && (
                                        <ShieldCheck className="w-3.5 h-3.5 text-[#FF6600]" />
                                      )}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <MapPin className="w-3 h-3" />
                                      {prod.location.city}
                                    </span>
                                    <span className="bg-slate-100 px-2 py-0.5 rounded-full font-semibold">
                                      {prod.categoryName}
                                    </span>
                                    {prod.postedTime && <span>{prod.postedTime}</span>}
                                  </div>
                                </div>
                              </div>

                              <p className="text-[13px] text-slate-600 line-clamp-2 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                {prod.description}
                              </p>

                              {confirmRejectId === prod.id ? (
                                <div className="flex items-center justify-between gap-3 p-3 bg-red-50 border border-red-200 rounded-xl">
                                  <p className="text-sm font-semibold text-red-800">Reject this ad?</p>
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => {
                                        onRejectProduct(prod.id);
                                        setConfirmRejectId(null);
                                      }}
                                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl cursor-pointer"
                                    >
                                      Yes, reject
                                    </button>
                                    <button
                                      onClick={() => setConfirmRejectId(null)}
                                      className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-sm font-bold rounded-xl cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="grid grid-cols-2 gap-2.5">
                                  <button
                                    onClick={() => onApproveProduct(prod.id)}
                                    className="py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm shadow-orange-500/25 active:scale-[0.98]"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Approve (Publish Live)</span>
                                  </button>
                                  <button
                                    onClick={() => setConfirmRejectId(prod.id)}
                                    className="py-2.5 bg-red-100 hover:bg-red-200 text-red-700 font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                                  >
                                    <XCircle className="w-4 h-4" />
                                    <span>Reject Ad</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 2: SELLER PLANS */}
              {activeTab === 'plans' && (
                <div className="space-y-4">
                  <SectionHeader
                    icon={<Layers className="w-5 h-5 text-[#FF6600] shrink-0" />}
                    title="Seller Subscription Tier Configuration"
                    subtitle="Configure prices, listing allowances, and monthly boost allocations"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {sellerPlans.map((plan) => {
                      const isEditing = editingPlanId === plan.id;
                      return (
                        <div key={plan.id} className={`${cardCls} p-4 space-y-3.5`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">{plan.badge}</span>
                              <h5 className="font-extrabold text-slate-900 text-base">{plan.name}</h5>
                            </div>
                            <EditSaveButton
                              editing={isEditing}
                              onEdit={() => startEditPlan(plan)}
                              onSave={() => saveEditPlan(plan.id)}
                              title="Edit Plan Limits"
                            />
                          </div>

                          {isEditing ? (
                            <div className="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                              <div>
                                <label className={labelCls}>Monthly Price (₦)</label>
                                <input
                                  type="number"
                                  value={planForm.priceMonthly}
                                  onChange={(e) => setPlanForm({ ...planForm, priceMonthly: Number(e.target.value) })}
                                  className={inputCls}
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className={labelCls}>Listing Limit</label>
                                  <input
                                    type="number"
                                    value={planForm.listingLimit}
                                    onChange={(e) => setPlanForm({ ...planForm, listingLimit: Number(e.target.value) })}
                                    className={inputCls}
                                  />
                                </div>
                                <div>
                                  <label className={labelCls}>Monthly Boosts</label>
                                  <input
                                    type="number"
                                    value={planForm.monthlyBoosts}
                                    onChange={(e) => setPlanForm({ ...planForm, monthlyBoosts: Number(e.target.value) })}
                                    className={inputCls}
                                  />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="grid grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                              <div>
                                <span className="text-xs text-slate-500 block">Monthly Price</span>
                                <span className="font-extrabold text-[#FF6600]">
                                  {plan.priceMonthly === 0 ? 'FREE' : `₦ ${plan.priceMonthly.toLocaleString()}`}
                                </span>
                              </div>
                              <div>
                                <span className="text-xs text-slate-500 block">Listing Limit</span>
                                <span className="font-extrabold text-slate-800">
                                  {plan.listingLimit >= 999 ? 'Unlimited' : plan.listingLimit}
                                </span>
                              </div>
                              <div>
                                <span className="text-xs text-slate-500 block">Boosts</span>
                                <span className="font-extrabold text-amber-600">{plan.monthlyBoosts} / mo</span>
                              </div>
                            </div>
                          )}

                          <div className="space-y-1.5 text-[13px] text-slate-600">
                            {plan.features.slice(0, 3).map((feat, idx) => (
                              <div key={idx} className="flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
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

              {activeTab === 'fees' && (
                <div className="space-y-4">
                  <SectionHeader
                    icon={<Banknote className="w-5 h-5 text-[#FF6600] shrink-0" />}
                    title="Dias Deal Service Fee"
                    subtitle="Configure the optional buyer fee for platform-managed checkout"
                  />
                  <div className={`${cardCls} p-4 sm:p-5 space-y-4`}>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                      <p className="font-bold text-sm">Jiji-style classifieds model</p>
                      <p className="text-xs mt-1 leading-relaxed">Direct Deals stay free of transaction commission. Dias earns from seller subscriptions and paid listing promotions. These fee settings apply only when a buyer chooses Dias Deal checkout.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Buyer service fee (%)</label>
                        <input
                          type="number"
                          min="0"
                          max="20"
                          step="0.1"
                          value={feeForm.buyerFeePercent}
                          onChange={(e) => setFeeForm({ ...feeForm, buyerFeePercent: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })}
                          className={inputCls}
                        />
                        <p className="text-[11px] text-slate-500 mt-1">Calculated from the item subtotal. Maximum 20%.</p>
                      </div>
                      <div>
                        <label className={labelCls}>Fixed buyer service fee (₦)</label>
                        <input
                          type="number"
                          min="0"
                          max="10000"
                          step="1"
                          value={feeForm.buyerFeeFixedMinor / 100}
                          onChange={(e) => setFeeForm({ ...feeForm, buyerFeeFixedMinor: Math.round(Math.max(0, Math.min(10000, Number(e.target.value) || 0)) * 100) })}
                          className={inputCls}
                        />
                        <p className="text-[11px] text-slate-500 mt-1">Optional flat fee added to Dias Deal checkout.</p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600">
                      Example: a ₦10,000 Dias Deal subtotal will show the exact service fee and final amount before the buyer is redirected to Paystack. The fee is locked when checkout is created; later setting changes do not alter an existing payment.
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">Set both values to zero to keep Dias Deal checkout fee-free.</p>
                      <button
                        onClick={() => onUpdateDiasDealFees(feeForm)}
                        className="px-4 py-2.5 rounded-xl bg-[#0A3D2E] text-white font-bold text-sm hover:bg-[#104C3B] cursor-pointer"
                      >
                        Save Dias Deal Fees
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: PROMOTION PACKAGES */}
              {activeTab === 'promotions' && (
                <div className="space-y-4">
                  <SectionHeader
                    icon={<Rocket className="w-5 h-5 text-[#FF6600] shrink-0" />}
                    title="Paid Listing Promotion Packages"
                    subtitle="Configure prices and placement duration for Boost, Top, Featured, and Homepage spots"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {promotionPackages.map((pkg) => {
                      const isEditing = editingPromoId === pkg.id;
                      return (
                        <div key={pkg.id} className={`${cardCls} p-4 space-y-3.5`}>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-xs font-bold text-orange-600 uppercase tracking-wider">{pkg.badgeLabel}</span>
                              <h5 className="font-extrabold text-slate-900 text-base">{pkg.title}</h5>
                            </div>
                            <EditSaveButton
                              editing={isEditing}
                              onEdit={() => startEditPromo(pkg)}
                              onSave={() => saveEditPromo(pkg.id)}
                              title="Edit Package"
                            />
                          </div>

                          {isEditing ? (
                            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                              <div>
                                <label className={labelCls}>Price (₦)</label>
                                <input
                                  type="number"
                                  value={promoForm.price}
                                  onChange={(e) => setPromoForm({ ...promoForm, price: Number(e.target.value) })}
                                  className={inputCls}
                                />
                              </div>
                              <div>
                                <label className={labelCls}>Duration (Days)</label>
                                <input
                                  type="number"
                                  value={promoForm.durationDays}
                                  onChange={(e) => setPromoForm({ ...promoForm, durationDays: Number(e.target.value) })}
                                  className={inputCls}
                                />
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                              <div>
                                <span className="text-xs text-slate-500 block">Standard Fee</span>
                                <span className="font-extrabold text-[#FF6600] text-base">₦ {pkg.price.toLocaleString()}</span>
                              </div>
                              <div className="text-right">
                                <span className="text-xs text-slate-500 block">Placement Duration</span>
                                <span className="font-extrabold text-slate-800">{pkg.durationDays} Days</span>
                              </div>
                            </div>
                          )}

                          <p className="text-[13px] text-slate-500">{pkg.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* TAB 4: AD BANNERS */}
              {activeTab === 'ads' && (
                <div className="space-y-4">
                  <SectionHeader
                    icon={<ImageIcon className="w-5 h-5 text-[#FF6600] shrink-0" />}
                    title="Third-Party Sponsored Ad Campaigns"
                    subtitle="Manage affiliate logistics, banking & enterprise diaspora display banners"
                    right={
                      <button
                        onClick={() => setIsAddingAd(!isAddingAd)}
                        className="px-4 py-2 bg-[#FF6600] hover:bg-[#E05A00] text-white text-sm font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm shadow-orange-500/25 shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{isAddingAd ? 'Cancel' : 'Add Campaign'}</span>
                      </button>
                    }
                  />

                  {isAddingAd && (
                    <form onSubmit={handleCreateAd} className="p-4 bg-orange-50/60 rounded-2xl border border-orange-200 space-y-3.5">
                      <h5 className="font-bold text-slate-900 text-sm">Create New Sponsored Banner</h5>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Campaign Headline</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. AfriCargo Express Flights"
                            value={newAdTitle}
                            onChange={(e) => setNewAdTitle(e.target.value)}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Advertiser Company</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. AfriCargo Logistics Ltd"
                            value={newAdAdvertiser}
                            onChange={(e) => setNewAdAdvertiser(e.target.value)}
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Banner Image URL</label>
                          <input
                            type="text"
                            required
                            value={newAdImage}
                            onChange={(e) => setNewAdImage(e.target.value)}
                            className={`${inputCls} font-mono text-xs`}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Target Destination URL</label>
                          <input
                            type="text"
                            required
                            value={newAdUrl}
                            onChange={(e) => setNewAdUrl(e.target.value)}
                            className={`${inputCls} font-mono text-xs`}
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-3 bg-[#FF6600] text-white font-bold rounded-xl text-sm hover:bg-[#E05A00] cursor-pointer shadow-sm shadow-orange-500/25"
                      >
                        Launch Sponsored Campaign
                      </button>
                    </form>
                  )}

                  <div className="space-y-3.5">
                    {adCampaigns.map((ad) => (
                      <div key={ad.id} className={`${cardCls} p-4 flex flex-col sm:flex-row items-center gap-4`}>
                        <img
                          src={ad.imageUrl}
                          alt=""
                          className="w-full sm:w-32 h-24 rounded-xl object-cover border border-slate-200 shrink-0"
                        />

                        <div className="flex-1 min-w-0 space-y-1 w-full text-left">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full uppercase ${
                                ad.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {ad.status}
                            </span>
                            <span className="text-[11px] text-slate-400 font-bold uppercase">{ad.placement}</span>
                          </div>

                          <h5 className="font-extrabold text-slate-900 text-base truncate">{ad.title}</h5>
                          <p className="text-[13px] text-slate-500">
                            Advertiser: <strong className="text-slate-700">{ad.advertiserName}</strong>
                          </p>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                            <span className="flex items-center gap-1">
                              <Eye className="w-3.5 h-3.5" />
                              {ad.impressions.toLocaleString()} views
                            </span>
                            <span className="flex items-center gap-1">
                              <MousePointerClick className="w-3.5 h-3.5" />
                              {ad.clicks.toLocaleString()} clicks
                            </span>
                            <span className="text-emerald-700 font-bold">
                              CTR: {ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(1) : 0}%
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => toggleAdStatus(ad.id)}
                          className={`px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 cursor-pointer shrink-0 w-full sm:w-auto justify-center ${
                            ad.status === 'active'
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              : 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                          }`}
                        >
                          {ad.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          <span>{ad.status === 'active' ? 'Pause Ad' : 'Resume'}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB: SELLER VERIFICATION REVIEW */}
              {activeTab === 'verification' && (
                <div className="space-y-4">
                  <SectionHeader
                    icon={<ShieldCheck className="w-5 h-5 text-emerald-600" />}
                    title={`Seller Verification Requests (${sellerVerifications.length})`}
                    subtitle="Review submitted identity and contact details before granting selling privileges."
                  />
                  {sellerVerifications.length === 0 ? (
                    <div className="py-12 text-center text-sm text-slate-500">No seller verification requests are waiting for review.</div>
                  ) : sellerVerifications.map((submission) => (
                    <div key={submission.id} className={`${cardCls} p-4 space-y-3`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h5 className="font-bold text-slate-900">{submission.fullName}</h5>
                          <p className="text-[11px] text-slate-500">Account UID: <span className="font-mono">{submission.uid}</span></p>
                        </div>
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-extrabold uppercase text-amber-800">Pending review</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                        <p><strong>Phone:</strong> {submission.phone}</p>
                        <p><strong>Address:</strong> {submission.address}</p>
                        <p><strong>ID type:</strong> {submission.idType}</p>
                        <p><strong>ID number:</strong> <span className="font-mono">{submission.idNumber}</span></p>
                        <p><strong>Submitted:</strong> {submission.submittedAt ? new Date(submission.submittedAt).toLocaleString() : '—'}</p>
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs">
                        {submission.profileImage && <a href={submission.profileImage} target="_blank" rel="noreferrer" className="text-orange-700 underline">Open profile photo</a>}
                        {submission.hasDocument && <a href={diasApiUrl(`/api/admin/seller-verifications/${encodeURIComponent(submission.id)}/document`)} target="_blank" rel="noreferrer" className="text-orange-700 underline">Open private ID document (admin only)</a>}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button onClick={() => onReviewSellerVerification(submission, 'approved')} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white">Approve seller</button>
                        <button onClick={() => onReviewSellerVerification(submission, 'rejected')} className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700">Reject verification</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* TAB: MANUAL BANK TRANSFER REVIEW */}
              {activeTab === 'payments' && (
                <div className="space-y-4">
                  <SectionHeader icon={<Building2 className="w-5 h-5 text-emerald-600" />} title={`Manual Bank Transfers (${paymentRequests.filter((item) => item.status === 'pending').length} pending)`} subtitle="Check the actual bank statement before approving any transfer." />
                  {paymentRequests.length === 0 ? <div className="py-12 text-center text-sm text-slate-500">No bank-transfer requests have been submitted.</div> : paymentRequests.map((request) => (
                    <div key={request.id} className={`${cardCls} p-4 space-y-3`}>
                      <div className="flex flex-wrap items-center justify-between gap-2"><div><h5 className="font-bold text-slate-900">{request.packageName}</h5><p className="text-[11px] text-slate-500">{request.purpose.replace('_', ' ')} · User {request.userId}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase ${request.status === 'pending' ? 'bg-amber-100 text-amber-800' : request.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>{request.status}</span></div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600"><p><strong>Amount:</strong> ₦ {request.amount.toLocaleString()}</p><p><strong>Transfer name:</strong> {request.senderName}</p><p><strong>Transfer date:</strong> {request.transferDate}</p><p><strong>Reference:</strong> <span className="font-mono">{request.reference}</span></p><p><strong>Submitted:</strong> {request.createdAt ? new Date(request.createdAt).toLocaleString() : '—'}</p>{request.receiptKey && <p><strong>Receipt:</strong> <a href={diasApiUrl(`/api/private-files?key=${encodeURIComponent(request.receiptKey)}`)} target="_blank" rel="noreferrer" className="text-orange-700 underline">Open private receipt</a></p>}</div>
                      {request.status === 'pending' && <div className="flex flex-wrap gap-2"><button onClick={() => onReviewPaymentRequest(request, 'approved')} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white">Confirm payment & activate</button><button onClick={() => onReviewPaymentRequest(request, 'rejected')} className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700">Reject payment</button></div>}
                    </div>
                  ))}
                </div>
              )}


              {activeTab === 'disputes' && (
                <div className="space-y-4">
                  <SectionHeader icon={<AlertCircle className="h-5 w-5 text-amber-600" />} title="Dias Deal Disputes" subtitle="Review buyer complaints submitted during the 24-hour inspection window. A buyer-favour decision requests a Paystack refund." />
                  {orderDisputes.length === 0 ? (
                    <div className={cardCls + " p-8 text-center text-sm text-slate-500"}>No order disputes have been submitted.</div>
                  ) : (
                    <div className="space-y-3">
                      {orderDisputes.map(dispute => (
                        <article key={dispute.id} className={cardCls + " space-y-3 p-4"}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Order #{String(dispute.order_id).slice(-8).toUpperCase()}</p>
                              <p className="mt-1 text-xs font-semibold text-slate-800">{dispute.buyer_email} · Buyer</p>
                              <p className="text-xs text-slate-600">{dispute.seller_email} · Seller</p>
                            </div>
                            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold capitalize text-amber-900">{dispute.status}</span>
                          </div>
                          <div className="rounded-xl bg-slate-50 p-3 text-xs">
                            <p><strong>Reason:</strong> {dispute.reason}</p>
                            <p className="mt-2 whitespace-pre-wrap text-slate-700">{dispute.details}</p>
                            <p className="mt-2 font-bold text-slate-900">Order amount: ₦ {(Number(dispute.subtotal_minor || 0) / 100).toLocaleString('en-NG')}</p>
                            <p className="mt-1 text-[10px] text-slate-500">Submitted: {dispute.created_at ? new Date(dispute.created_at).toLocaleString() : '—'}</p>
                          </div>
                          {dispute.status !== 'resolved_buyer' && dispute.status !== 'resolved_seller' && (
                            <div className="flex flex-wrap gap-2">
                              {dispute.status === 'pending' && <button onClick={() => onReviewOrderDispute(dispute.id, 'reviewing')} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">Mark reviewing</button>}
                              <button onClick={() => onReviewOrderDispute(dispute.id, 'resolved_buyer')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Resolve for buyer · request refund</button>
                              <button onClick={() => onReviewOrderDispute(dispute.id, 'resolved_seller')} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700">Resolve for seller</button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}


              {activeTab === 'payouts' && (
                <div className="space-y-4">
                  <SectionHeader icon={<Wallet className="h-5 w-5 text-emerald-700" />} title="Seller settlements & payouts" subtitle="Review seller balances and approve Paystack bank transfers. Transfers require a funded, transfer-enabled Paystack business account." />
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-900">
                    Approve a payout only after checking the seller, verified beneficiary, amount and available Paystack balance. Paystack may request a business-owner OTP before the transfer proceeds. A payout is not marked paid until Paystack confirms success.
                  </div>
                  {sellerPayouts.length === 0 ? (
                    <div className={cardCls + " p-8 text-center text-sm text-slate-500"}>No seller payout requests have been submitted.</div>
                  ) : (
                    <div className="space-y-3">
                      {sellerPayouts.map(payout => (
                        <article key={payout.id} className={cardCls + " space-y-3 p-4"}>
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-slate-900">{payout.seller_name || payout.seller_email}</p>
                              <p className="text-[10px] text-slate-500">{payout.seller_email}</p>
                              <p className="mt-1 font-mono text-[10px] text-slate-500">{payout.reference}</p>
                            </div>
                            <span className={"rounded-full px-2.5 py-1 text-[10px] font-bold capitalize " + (payout.status === 'success' ? 'bg-emerald-100 text-emerald-800' : ['failed','rejected','reversed'].includes(payout.status) ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-900')}>{payout.status}</span>
                          </div>
                          <div className="rounded-xl bg-slate-50 p-3 text-xs">
                            <p className="text-lg font-black text-slate-900">₦ {(Number(payout.amount_minor || 0) / 100).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                            <p className="mt-1"><strong>Bank:</strong> {payout.bank_name || '—'}</p>
                            <p><strong>Account:</strong> {payout.account_name || '—'} · {payout.masked_account_number || '—'}</p>
                            <p className="mt-1"><strong>Requested:</strong> {payout.requested_at ? new Date(payout.requested_at).toLocaleString() : '—'}</p>
                            {payout.failure_message && <p className="mt-2 text-red-700"><strong>Transfer note:</strong> {payout.failure_message}</p>}
                            {payout.admin_note && <p className="mt-1 text-slate-600"><strong>Admin note:</strong> {payout.admin_note}</p>}
                          </div>
                          {payout.status === 'pending' && (
                            <div className="flex flex-wrap gap-2">
                              <button onClick={() => onReviewSellerPayout(payout.id, 'approve')} className="flex-1 rounded-lg bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white">Approve & initiate transfer</button>
                              <button onClick={() => { const note = window.prompt('Reason for declining this payout request:'); if (note !== null) onReviewSellerPayout(payout.id, 'reject', note); }} className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700">Reject</button>
                            </div>
                          )}
                          {payout.status === 'otp' && (
                            <button onClick={() => { const otp = window.prompt('Enter the Paystack transfer OTP sent to the business owner:'); if (otp) onReviewSellerPayout(payout.id, 'finalize', otp.trim()); }} className="w-full rounded-lg bg-slate-900 px-3 py-2.5 text-xs font-bold text-white">Enter Paystack OTP to continue</button>
                          )}
                          {payout.status === 'processing' && (
                            <div className="space-y-2">
                              <p className="rounded-lg bg-blue-50 p-2.5 text-center text-[11px] font-semibold text-blue-800">Paystack is processing this transfer. Final status will arrive through the verified webhook.</p>
                              <button onClick={() => onReviewSellerPayout(payout.id, 'verify')} className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-bold text-blue-800">Refresh Paystack transfer status</button>
                            </div>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: REVENUE & TRANSACTIONS */}
              {activeTab === 'revenue' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                    <div className="p-4 bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl shadow-sm">
                      <span className="text-xs text-slate-400 font-bold block uppercase tracking-wider">Total Platform Revenue</span>
                      <div className="text-2xl font-black text-amber-400 mt-1.5">₦ {totalRevenue.toLocaleString()}</div>
                      <p className="text-xs text-slate-300 mt-1">Verified gross marketplace earnings</p>
                    </div>

                    <div className={`${cardCls} p-4`}>
                      <span className="text-xs text-slate-500 font-bold block uppercase tracking-wider">Listing Promotions</span>
                      <div className="text-xl font-black text-[#FF6600] mt-1.5">₦ {promoRevenue.toLocaleString()}</div>
                      <p className="text-xs text-slate-400 mt-1">Boost, Top & Featured placements</p>
                    </div>

                    <div className={`${cardCls} p-4`}>
                      <span className="text-xs text-slate-500 font-bold block uppercase tracking-wider">Seller Subscriptions</span>
                      <div className="text-xl font-black text-emerald-700 mt-1.5">₦ {subRevenue.toLocaleString()}</div>
                      <p className="text-xs text-slate-400 mt-1">Starter, Business & VIP tiers</p>
                    </div>

                    <div className={`${cardCls} p-4`}>
                      <span className="text-xs text-slate-500 font-bold block uppercase tracking-wider">Dias Deal Service Fees</span>
                      <div className="text-xl font-black text-sky-700 mt-1.5">₦ {diasDealFeeRevenue.toLocaleString()}</div>
                      <p className="text-xs text-slate-400 mt-1">Net fees after processed refunds · {diasDealRevenue?.paidCheckouts || 0} successful checkouts</p>
                    </div>
                  </div>

                  {/* Revenue split bar */}
                  {totalRevenue > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-100">
                        <div className="bg-[#FF6600]" style={{ width: `${(promoRevenue / totalRevenue) * 100}%` }} />
                        <div className="bg-emerald-500" style={{ width: `${(subRevenue / totalRevenue) * 100}%` }} />
                        <div className="bg-sky-500" style={{ width: `${(diasDealFeeRevenue / totalRevenue) * 100}%` }} />
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#FF6600]" />
                          Promotions {Math.round((promoRevenue / totalRevenue) * 100)}%
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          Subscriptions {Math.round((subRevenue / totalRevenue) * 100)}%
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                          Dias Deal fees {Math.round((diasDealFeeRevenue / totalRevenue) * 100)}%
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-slate-900 text-base">Auditable Transaction History ({transactions.length})</h4>
                      <span className="text-xs text-slate-400">Idempotent record log</span>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-[0_2px_8px_rgba(15,23,42,0.05)]">
                      {transactions.map((tx) => (
                        <div key={tx.id} className="p-4 flex items-center justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-slate-900 text-sm">{tx.description}</span>
                              <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                                {tx.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 font-mono break-all">
                              Invoice: {tx.invoiceNumber} · {tx.timestamp} · ID: {tx.id}
                            </p>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="text-base font-black text-slate-900 block">₦ {tx.amount.toLocaleString()}</span>
                            <span className="text-xs text-slate-400 capitalize">{tx.type}</span>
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

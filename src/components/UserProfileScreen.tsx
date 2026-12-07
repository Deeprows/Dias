import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Share2,
  ShieldCheck,
  BadgeCheck,
  Briefcase,
  MapPin,
  Calendar,
  Star,
  Clock,
  Phone,
  MessageCircle,
  MessageSquare,
  Eye,
  Heart,
  Package,
  ArrowDownUp,
  Lock,
  Pencil,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { Product, SellerProfile } from '../types';

/* ───────────────────────── Types & helpers ───────────────────────── */

export type UserRole = 'seller' | 'buyer' | 'both';

/** A normalised public profile for any account (buyer or seller). */
export interface PublicUser {
  id: string;
  name: string;
  avatar: string;
  banner?: string;
  bio?: string;
  profession?: string;
  role: UserRole;
  locationText: string;
  memberSince: string;
  isIdentityVerified: boolean;
  isPhoneVerified: boolean;
  isSellerVerified?: boolean;
  rating?: number;
  reviewCount?: number;
  completedOrders?: number;
  responseTime?: string;
  phone?: string;
  /** Private fields – only rendered on your own profile */
  idType?: string;
  idNumber?: string;
  address?: string;
}

export const CURRENT_USER_ID = 'me';

/** Same ownership rule the rest of the app uses for "my" ads. */
export const isCurrentUserProduct = (p: Product, userId?: string | null): boolean =>
  !!userId && p.seller.id === userId;

export const userFromSeller = (seller: SellerProfile): PublicUser => ({
  id: seller.id,
  name: seller.storeName,
  avatar: seller.logo,
  banner: seller.banner,
  bio: seller.description,
  role: 'seller',
  locationText: [seller.location.city, seller.location.country].filter(Boolean).join(', '),
  memberSince: seller.memberSince,
  isIdentityVerified: seller.isIdentityVerified,
  isPhoneVerified: !!seller.phoneContact,
  isSellerVerified: seller.isSellerVerified,
  rating: seller.rating,
  reviewCount: seller.reviewCount,
  completedOrders: seller.completedOrders,
  responseTime: seller.responseTime,
  phone: seller.phoneContact,
});

export interface AccountProfileData {
  name: string;
  phone: string;
  isPhoneVerified: boolean;
  idType: string;
  idNumber: string;
  isIdVerified: boolean;
  address: string;
  profileImage: string;
  profession?: string;
  bio?: string;
}

/** Builds the signed-in user's own profile (buyer, seller, or both). */
export const userFromAccount = (
  account: AccountProfileData,
  ownProducts: Product[],
  location = 'Lagos, Nigeria',
  memberSince = 'Nov 2026',
  userId = ''
): PublicUser => {
  const mine = ownProducts[0]?.seller;
  return {
    id: userId,
    name: account.name,
    avatar: account.profileImage,
    bio: account.bio || mine?.description || 'Diaspora Mall member.',
    profession: account.profession || undefined,
    role: ownProducts.length > 0 ? 'both' : 'buyer',
    locationText: location,
    memberSince,
    isIdentityVerified: account.isIdVerified,
    isPhoneVerified: account.isPhoneVerified,
    isSellerVerified: ownProducts.length > 0 ? !!mine?.isSellerVerified : undefined,
    rating: mine?.rating,
    reviewCount: mine?.reviewCount,
    completedOrders: mine?.completedOrders,
    responseTime: mine?.responseTime,
    phone: account.phone,
    idType: account.idType,
    idNumber: account.idNumber,
    address: account.address,
  };
};

const ROLE_LABEL: Record<UserRole, string> = {
  seller: 'Seller',
  buyer: 'Buyer',
  both: 'Buyer & Seller',
};

type AdFilter = 'all' | 'active' | 'sold' | 'other';

const timestampOf = (p: Product): number => {
  const t = Date.parse(p.createdAt);
  return Number.isNaN(t) ? 0 : t;
};

const dayKey = (ts: number) => {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const dayLabel = (ts: number): string => {
  if (!ts) return 'Earlier';
  const d = new Date(ts);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(ts) === dayKey(today.getTime())) return 'Today';
  if (dayKey(ts) === dayKey(yesterday.getTime())) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

const timeLabel = (ts: number): string =>
  ts ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

const STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pending review', cls: 'bg-amber-100 text-amber-800' },
  paused: { label: 'Paused', cls: 'bg-slate-200 text-slate-700' },
  sold: { label: 'Sold', cls: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-700' },
  draft: { label: 'Draft', cls: 'bg-slate-200 text-slate-700' },
  archived: { label: 'Archived', cls: 'bg-slate-200 text-slate-700' },
};

/* ───────────────────────── Component ───────────────────────── */

interface UserProfileScreenProps {
  user: PublicUser;
  /** Every product in the app; the screen picks out this user's ads. */
  products: Product[];
  isOwnProfile?: boolean;
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onMessage?: (user: PublicUser) => void;
  /** Own profile only: jump to the dashboard / edit screen */
  onEditProfile?: () => void;
  onManageListings?: () => void;
}

export const UserProfileScreen: React.FC<UserProfileScreenProps> = ({
  user,
  products,
  isOwnProfile = false,
  onBack,
  onSelectProduct,
  onMessage,
  onEditProfile,
  onManageListings,
}) => {
  const [newestFirst, setNewestFirst] = useState(true);
  const [filter, setFilter] = useState<AdFilter>('all');
  const [showPhone, setShowPhone] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // All ads that belong to this user
  const userAds = useMemo(
    () =>
      products.filter((p) =>
        p.seller.id === user.id
      ),
    [products, user.id, isOwnProfile]
  );

  // Visitors only see live and sold ads; owners see everything they posted
  const visibleAds = useMemo(
    () =>
      userAds.filter((p) => {
        if (isOwnProfile) return true;
        return !p.status || p.status === 'approved' || p.status === 'sold';
      }),
    [userAds, isOwnProfile]
  );

  const isActive = (p: Product) => !p.status || p.status === 'approved';

  const counts = {
    all: visibleAds.length,
    active: visibleAds.filter(isActive).length,
    sold: visibleAds.filter((p) => p.status === 'sold').length,
    other: visibleAds.filter((p) => !isActive(p) && p.status !== 'sold').length,
  };

  const sortedAds = useMemo(() => {
    const list = visibleAds.filter((p) => {
      if (filter === 'active') return isActive(p);
      if (filter === 'sold') return p.status === 'sold';
      if (filter === 'other') return !isActive(p) && p.status !== 'sold';
      return true;
    });
    return [...list].sort((a, b) =>
      newestFirst ? timestampOf(b) - timestampOf(a) : timestampOf(a) - timestampOf(b)
    );
  }, [visibleAds, filter, newestFirst]);

  // Group by calendar day, keeping the chosen sort order
  const groups = useMemo(() => {
    const out: { key: string; label: string; items: Product[] }[] = [];
    sortedAds.forEach((p) => {
      const ts = timestampOf(p);
      const key = ts ? dayKey(ts) : 'unknown';
      const last = out[out.length - 1];
      if (last && last.key === key) last.items.push(p);
      else out.push({ key, label: dayLabel(ts), items: [p] });
    });
    return out;
  }, [sortedAds]);

  const totalViews = visibleAds.reduce((s, p) => s + (p.viewsCount || 0), 0);
  const totalLikes = visibleAds.reduce((s, p) => s + (p.likesCount || 0), 0);
  const isSeller = user.role !== 'buyer';

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  const handleShare = () => {
    const link = `${window.location.origin}/?profile=${encodeURIComponent(user.id)}`;
    if (navigator.share) {
      navigator
        .share({ title: `${user.name} on Diaspora Mall`, text: `View ${user.name}'s profile and ads on Diaspora Mall`, url: link })
        .catch(() => {});
    } else {
      navigator.clipboard?.writeText(link);
      flash('🔗 Profile link copied');
    }
  };

  const whatsappUrl = () => {
    let clean = (user.phone || '').replace(/[^0-9]/g, '');
    if (clean.startsWith('0') && clean.length === 11) clean = '234' + clean.slice(1);
    if (!clean) return undefined;
    return `https://wa.me/${clean}?text=${encodeURIComponent(`Hello ${user.name}, I found your profile on Diaspora Mall.`)}`;
  };

  const filterChips: { id: AdFilter; label: string; show: boolean }[] = [
    { id: 'all', label: 'All', show: true },
    { id: 'active', label: 'Active', show: true },
    { id: 'sold', label: 'Sold', show: counts.sold > 0 || isOwnProfile },
    { id: 'other', label: 'Pending & paused', show: isOwnProfile && counts.other > 0 },
  ];

  const verifications = [
    { ok: user.isIdentityVerified, label: 'Identity (ID) verified' },
    { ok: user.isPhoneVerified, label: 'Phone number verified' },
    ...(isSeller ? [{ ok: !!user.isSellerVerified, label: 'Seller storefront verified' }] : []),
  ];

  return (
    <div className="flex-1 bg-[#FAF8F5] min-h-screen pb-10">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-3 py-2.5 flex items-center justify-between">
        <button
          onClick={onBack}
          className="p-2 -ml-1 rounded-full text-[#FF6600] hover:bg-orange-50 cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-sm font-bold text-slate-900 truncate px-2">
          {isOwnProfile ? 'My Profile' : user.name}
        </h1>
        <button
          onClick={handleShare}
          className="p-2 -mr-1 rounded-full text-slate-600 hover:bg-slate-100 cursor-pointer"
          aria-label="Share profile"
        >
          <Share2 className="w-5 h-5" />
        </button>
      </div>

      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-xl">
          {toast}
        </div>
      )}

      {/* Banner + identity */}
      <div className="relative">
        <div
          className="h-28 bg-gradient-to-br from-[#FF6600] via-orange-500 to-amber-400"
          style={user.banner ? { backgroundImage: `url(${user.banner})`, backgroundSize: 'cover', backgroundPosition: 'center' } : undefined}
        />
        <div className="px-4 -mt-12">
          <div className="flex items-end justify-between">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md bg-white"
              />
            ) : (
              <div className="w-24 h-24 rounded-full border-4 border-white shadow-md bg-orange-100 text-[#FF6600] flex items-center justify-center text-3xl font-black">
                {(user.name || 'D').trim().charAt(0).toUpperCase()}
              </div>
            )}
            {isOwnProfile && onEditProfile && (
              <button
                onClick={onEditProfile}
                className="mb-1 flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:border-orange-300 text-slate-800 text-xs font-bold rounded-xl shadow-sm cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 text-[#FF6600]" />
                Edit profile
              </button>
            )}
          </div>

          <div className="mt-3">
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span className="truncate">{user.name}</span>
              {user.isIdentityVerified && <ShieldCheck className="w-5 h-5 text-[#FF6600] shrink-0" />}
            </h2>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-slate-500">
              <span className="bg-orange-100 text-[#FF6600] font-bold px-2.5 py-0.5 rounded-full">
                {ROLE_LABEL[user.role]}
              </span>
              {user.locationText && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {user.locationText}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Member since {user.memberSince}
              </span>
            </div>
            {user.bio && <p className="text-[13px] text-slate-600 leading-relaxed mt-3">{user.bio}</p>}
            {user.profession && user.profession.toLowerCase() !== 'not specified' && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-bold text-orange-900">
                <Briefcase className="w-3.5 h-3.5 text-[#FF6600]" />
                <span>{user.profession}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="px-4 mt-4">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            {
              icon: <Package className="w-4 h-4 text-[#FF6600]" />,
              value: String(counts.active),
              label: 'Active ads',
            },
            isSeller
              ? {
                  icon: <Star className="w-4 h-4 text-amber-500 fill-amber-400" />,
                  value: user.rating ? user.rating.toFixed(1) : '–',
                  label: `${user.reviewCount ?? 0} reviews`,
                }
              : {
                  icon: <BadgeCheck className="w-4 h-4 text-emerald-600" />,
                  value: String(verifications.filter((v) => v.ok).length),
                  label: 'Verifications',
                },
            isSeller
              ? {
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
                  value: String(user.completedOrders ?? counts.sold),
                  label: 'Sales',
                }
              : {
                  icon: <Eye className="w-4 h-4 text-slate-500" />,
                  value: String(totalViews),
                  label: 'Ad views',
                },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.04)] py-3 px-2 text-center">
              <div className="flex items-center justify-center gap-1.5">
                {s.icon}
                <span className="text-lg font-extrabold text-slate-900 tabular-numbers">{s.value}</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="px-4 mt-4 flex gap-2.5">
        {isOwnProfile ? (
          onManageListings && (
            <button
              onClick={onManageListings}
              className="flex-1 py-3 bg-[#FF6600] hover:bg-[#E05A00] text-white text-sm font-bold rounded-2xl shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              <Package className="w-4 h-4" />
              Manage my listings
            </button>
          )
        ) : (
          <>
            {onMessage && (
              <button
                onClick={() => onMessage(user)}
                className="flex-1 py-3 bg-[#FF6600] hover:bg-[#E05A00] text-white text-sm font-bold rounded-2xl shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
              >
                <MessageSquare className="w-4 h-4" />
                Message
              </button>
            )}
            {user.phone && (
              <button
                onClick={() => setShowPhone(true)}
                className="flex-1 py-3 bg-white border border-slate-200 hover:border-orange-300 text-slate-900 text-sm font-bold rounded-2xl flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
              >
                <Phone className="w-4 h-4 text-[#FF6600]" />
                <span className="truncate">{showPhone ? user.phone : 'Show phone'}</span>
              </button>
            )}
            {whatsappUrl() && (
              <a
                href={whatsappUrl()}
                target="_blank"
                rel="noreferrer"
                className="w-12 shrink-0 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl flex items-center justify-center active:scale-95"
                aria-label="Chat on WhatsApp"
              >
                <MessageCircle className="w-5 h-5" />
              </a>
            )}
          </>
        )}
      </div>

      {/* About & trust details */}
      <div className="px-4 mt-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Trust & details</h3>
          <div className="space-y-2">
            {verifications.map((v) => (
              <div key={v.label} className="flex items-center gap-2 text-[13px]">
                <BadgeCheck className={`w-4 h-4 ${v.ok ? 'text-emerald-600' : 'text-slate-300'}`} />
                <span className={v.ok ? 'text-slate-800' : 'text-slate-400'}>{v.label}</span>
              </div>
            ))}
            {user.responseTime && isSeller && (
              <div className="flex items-center gap-2 text-[13px] text-slate-800">
                <Clock className="w-4 h-4 text-[#FF6600]" />
                Typically replies in {user.responseTime}
              </div>
            )}
            <div className="flex items-center gap-2 text-[13px] text-slate-800">
              <Heart className="w-4 h-4 text-rose-500" />
              {totalLikes} likes across all ads
            </div>
          </div>

          {isOwnProfile && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                <Lock className="w-3 h-3" /> Only visible to you
              </p>
              {user.phone && <p className="text-[13px] text-slate-700">Phone: {user.phone}</p>}
              {user.idType && (
                <p className="text-[13px] text-slate-700">
                  Government ID: <span className="font-semibold tracking-widest">••••••••</span> (private)
                </p>
              )}
              {user.address && <p className="text-[13px] text-slate-700">Address: {user.address}</p>}
            </div>
          )}
        </div>
      </div>

      {/* Ads timeline */}
      <div className="px-4 mt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">
            {isOwnProfile ? 'My ads' : 'Ads'} <span className="text-slate-400 font-bold">({counts.all})</span>
          </h3>
          <button
            onClick={() => setNewestFirst((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-xs font-bold text-slate-700 hover:border-orange-300 cursor-pointer"
          >
            <ArrowDownUp className="w-3.5 h-3.5 text-[#FF6600]" />
            {newestFirst ? 'Newest first' : 'Oldest first'}
          </button>
        </div>

        <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar">
          {filterChips
            .filter((c) => c.show)
            .map((c) => (
              <button
                key={c.id}
                onClick={() => setFilter(c.id)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  filter === c.id
                    ? 'bg-[#FF6600] text-white shadow-sm shadow-orange-500/30'
                    : 'bg-white text-slate-600 border border-slate-200 hover:border-orange-300'
                }`}
              >
                {c.label} ({counts[c.id]})
              </button>
            ))}
        </div>

        {groups.length === 0 ? (
          <div className="py-14 text-center">
            <Package className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">
              {user.role === 'buyer' ? 'No ads posted yet' : 'No ads to show'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {isOwnProfile ? 'Tap SELL to post your first ad.' : 'Ads this user posts will appear here.'}
            </p>
          </div>
        ) : (
          <div className="relative mt-5 pl-5">
            <div className="absolute left-[5px] top-2 bottom-2 w-px bg-orange-200" />
            {groups.map((g) => (
              <section key={g.key} className="relative mb-6 last:mb-0">
                <span className="absolute -left-5 top-0.5 w-3 h-3 rounded-full bg-[#FF6600] ring-4 ring-[#FAF8F5]" />
                <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-wide mb-2.5">
                  {g.label} <span className="text-slate-300 font-bold">· {g.items.length}</span>
                </h4>
                <div className="space-y-2.5">
                  {g.items.map((p) => {
                    const status = p.status && STATUS_STYLE[p.status];
                    const ts = timestampOf(p);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onSelectProduct(p)}
                        className="w-full text-left bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.04)] hover:border-orange-300 active:scale-[0.99] transition-all flex gap-3 p-2.5 cursor-pointer"
                      >
                        <div className="relative w-24 h-24 shrink-0 rounded-xl overflow-hidden bg-slate-100">
                          <img src={p.images[0]} alt="" className="w-full h-full object-cover" loading="lazy" />
                          {p.status === 'sold' && (
                            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                              <span className="text-[10px] font-extrabold text-white tracking-wider">SOLD</span>
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 py-0.5 flex flex-col">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-[13px] font-bold text-slate-900 leading-snug line-clamp-2">{p.title}</p>
                            <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
                          </div>
                          <p className="text-sm font-extrabold text-[#FF6600] mt-1">
                            {p.priceFormatted || `₦ ${p.price.toLocaleString()}`}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                              {p.categoryName}
                            </span>
                            {status && isOwnProfile && (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${status.cls}`}>
                                {status.label}
                              </span>
                            )}
                          </div>
                          <div className="mt-auto flex items-center gap-3 text-[11px] text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {timeLabel(ts) || p.postedTime}
                            </span>
                            <span className="flex items-center gap-1">
                              <Eye className="w-3 h-3" />
                              {p.viewsCount}
                            </span>
                            <span className="flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{p.location.city}</span>
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

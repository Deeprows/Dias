export type ProductCondition = 
  | 'Brand New' 
  | 'Like New' 
  | 'Excellent' 
  | 'Good' 
  | 'Refurbished';

export type InspectionMethod = 'physical_hub' | 'remote_reviewed' | 'none';

export interface LocationInfo {
  country: string;
  countryCode: string;
  city: string;
  flag: string;
}

export interface SellerProfile {
  id: string;
  storeName: string;
  logo: string;
  banner?: string;
  description: string;
  rating: number;
  reviewCount: number;
  completedOrders: number;
  location: LocationInfo;
  memberSince: string;
  isIdentityVerified: boolean;
  isSellerVerified: boolean;
  responseTime: string;
  phoneContact: string;
}

export interface InspectionReport {
  caseId: string;
  inspectorName: string;
  inspectionDate: string;
  hubLocation: string;
  method: 'Physical Hub Inspection' | 'Remote Verification';
  status: 'Passed' | 'Under Inspection' | 'Pending';
  checklist: {
    itemMatchesListing: boolean;
    conditionVerified: boolean;
    authenticityConfirmed: boolean;
    serialNumberChecked?: boolean;
    packagingCondition: 'Original & Sealed' | 'Intact' | 'Minor Wear';
    inspectorNotes: string;
  };
}

export interface Product {
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number; // Stored in baseline NGN or USD
  priceFormatted?: string;
  originalPrice?: number;
  originalPriceFormatted?: string;
  discountPercentage?: number;
  isNegotiable?: boolean;
  marketPriceRange?: string;
  sellerTenure?: string; // e.g. "3+ YEARS ON JIJI"
  conditionBadge?: string; // e.g. "Local Used", "Brand New", "Foreign Used"
  badgeType?: 'crown' | 'diamond' | 'verified';
  isPromoted?: boolean;
  isPaidPromotion?: boolean;
  promoType?: string;
  postedTime?: string; // e.g. "2 hours ago"
  specs?: { [key: string]: string };
  categoryId: string;
  categoryName: string;
  subcategory?: string;
  condition: ProductCondition;
  stock: number;
  images: string[];
  seller: SellerProfile;
  location: LocationInfo;
  isInspected: boolean;
  inspectionType: InspectionMethod;
  inspectionReport?: InspectionReport;
  deliveryOptions: {
    hubPickupAvailable: boolean;
    localDelivery: boolean;
    internationalShipping: boolean;
    estimatedDays: string;
    shippingFeeUSD: number;
  };
  isTrending?: boolean;
  isFeatured?: boolean;
  isNewlyListed?: boolean;
  viewsCount: number;
  likesCount: number;
  status?: 'draft' | 'pending' | 'approved' | 'rejected' | 'paused' | 'sold' | 'archived';
  promotion?: {
    type: 'boosted' | 'featured' | 'top_placement' | 'homepage';
    packageTitle: string;
    activatedAt: string;
    expiresAt: string;
    isExpired?: boolean;
  };
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  iconName: string;
  count: number;
  slug: string;
  subcategories: string[];
}

export interface CountryHub {
  code: string;
  name: string;
  flag: string;
  currency: {
    code: string;
    symbol: string;
    rateToUSD: number; // e.g. 1 USD = 1500 NGN, 1 USD = 0.79 GBP
  };
  primaryHub: {
    name: string;
    city: string;
    address: string;
    hours: string;
    status: 'Operational' | 'Expanding';
  };
  cities: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  includeHubInspection: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'verification' | 'order' | 'security' | 'promo';
  actionUrl?: string;
}

export interface FilterState {
  searchQuery: string;
  categoryId: string;
  countryCode: string;
  city: string;
  condition: string;
  minPrice: number;
  maxPrice: number;
  inspectionOnly: boolean;
  sortBy: 'recommended' | 'newest' | 'price_asc' | 'price_desc' | 'popular';
}

export interface ProfessionalPortfolioProject {
  id?: string;
  title: string;
  description: string;
  images: string[];
}

export interface ProfessionalSkill {
  id: string;
  userId?: string;
  status?: 'pending_review' | 'approved' | 'rejected';
  adminNote?: string;
  projects?: ProfessionalPortfolioProject[];
  name: string;
  profession: string;
  categoryId: string;
  location: LocationInfo;
  bio: string;
  rating: number;
  completedJobs: number;
  avatar: string;
  portfolioImages: string[];
  phone: string;
  whatsapp: string;
  isVerified: boolean;
  yearsExperience: string;
  linkedinUrl?: string;
  skillLevel?: string;
  skillBadge?: string;
}

export type SellerPlanTier = 'free' | 'starter' | 'business' | 'premium';

export interface DiasDealFeeConfig {
  buyerFeePercent: number;
  buyerFeeFixedMinor: number;
}

export interface SellerPlanConfig {
  id: string;
  tier: SellerPlanTier;
  name: string;
  badge: string;
  priceMonthly: number;
  priceAnnual: number;
  currency: string;
  listingLimit: number;
  monthlyBoosts: number;
  isPopular?: boolean;
  features: string[];
}

export interface SellerSubscription {
  planId: string;
  tier: SellerPlanTier;
  name: string;
  billingInterval: 'monthly' | 'annual';
  pricePaid: number;
  currency: string;
  listingLimit: number;
  boostsRemaining: number;
  renewalDate: string;
  status: 'active' | 'cancelled' | 'expired';
}

export interface PromotionPackage {
  id: string;
  type: 'boosted' | 'featured' | 'top_placement' | 'homepage';
  title: string;
  price: number;
  currency: string;
  durationDays: number;
  badgeLabel: string;
  description: string;
  features: string[];
}

export interface AdBannerCampaign {
  id: string;
  title: string;
  advertiserName: string;
  imageUrl: string;
  targetUrl: string;
  placement: 'homepage_banner' | 'category_banner' | 'search_sponsor' | 'detail_sponsor';
  startDate: string;
  endDate: string;
  status: 'active' | 'paused' | 'scheduled' | 'ended';
  impressions: number;
  clicks: number;
}

export interface PpcCampaign {
  id: string;
  productId: string;
  productTitle: string;
  dailyBudget: number;
  maxCpc: number;
  spent: number;
  remainingBudget: number;
  validClicks: number;
  status: 'active' | 'paused' | 'budget_exhausted' | 'ended';
}

export interface MonetizationTransaction {
  id: string;
  sellerId: string;
  amount: number;
  currency: string;
  type: 'promotion' | 'subscription' | 'ppc_topup' | 'escrow_fee';
  description: string;
  status: 'successful' | 'pending' | 'failed';
  timestamp: string;
  invoiceNumber: string;
}



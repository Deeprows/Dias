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
  status?: 'pending' | 'approved' | 'rejected';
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

export interface ProfessionalSkill {
  id: string;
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
}


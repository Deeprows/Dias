import React, { useState, useMemo, useEffect } from 'react';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CategoryGrid } from './components/CategoryGrid';
import { CategoryLandingPage } from './components/CategoryLandingPage';
import { ProductCard } from './components/ProductCard';
import { ProductDetailScreen } from './components/ProductDetailScreen';
import { BottomNav } from './components/BottomNav';
import { LocationModal } from './components/LocationModal';
import { PostAdModal } from './components/PostAdModal';
import { AuthModal } from './components/AuthModal';
import { CompleteRegistrationModal } from './components/CompleteRegistrationModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { MessagesScreen } from './components/MessagesScreen';
import {
  UserProfileScreen,
  PublicUser,
  userFromSeller,
  userFromAccount,
  isCurrentUserProduct,
  CURRENT_USER_ID,
} from './components/UserProfileScreen';
import { PriceRangeFilter } from './components/PriceRangeFilter';
import { MySalesAnalytics } from './components/MySalesAnalytics';
import { SellerPayoutsPanel } from './components/SellerPayoutsPanel';
import { NotificationsModal } from './components/NotificationsModal';
import { CartDrawer } from './components/CartDrawer';
import { OrdersScreen } from './components/OrdersScreen';
import { SkillsPortfolioSection } from './components/SkillsPortfolioSection';
import { LegalModal } from './components/LegalModal';
import { Footer } from './components/Footer';
import { AndroidAppModal } from './components/AndroidAppModal';
import { PromoteListingModal } from './components/PromoteListingModal';
import { SellerPlansModal } from './components/SellerPlansModal';
import { SellerListingsManager } from './components/SellerListingsManager';
import { ResetPasswordModal } from './components/ResetPasswordModal';
import { AdBannerCard } from './components/AdBannerCard';
import { detectBrowserLanguage, getTranslations, LanguageCode } from './utils/i18n';
import { subscribeToDiasAccount, updateDiasAccountProfile, verifyDiasEmail, type DiasporaAccountProfile } from './lib/auth';
import { uploadDiasFile } from './lib/api';
import { activatePromotionWithSellerCredit, approveManualPaymentRequest, createMarketplaceListing, moderateMarketplaceListing, openMarketplaceConversation, sendMarketplaceMessage, reviewManualPaymentRequest, reviewSellerVerification, submitSellerVerification, subscribeMarketplaceListings, subscribePendingPaymentRequests, subscribePendingSellerVerifications, subscribePlatformTransactions, subscribeSellerSubscription, subscribeSavedListingIds, setSavedListing, subscribeDiasNotifications, markAllDiasNotificationsRead, subscribeCart, addListingToCart, removeCartListing, clearDiasCart, createDiasOrder, verifyDiasPayment, subscribePriceAlertIds, setListingPriceAlert, reportMarketplaceListing, refreshMarketplaceListings, subscribeSellerAnalytics, subscribeDiasOrders, subscribeAdminDiasOrderDisputes, subscribeAdminSellerPayouts, reviewAdminSellerPayout, subscribeMyTransactions, updateDiasOrder, updateDiasOrderDelivery, openDiasOrderDispute, reviewDiasOrderDispute, updateMarketplaceListing, deleteMarketplaceListing, selectFreeSellerPlan, subscribeMarketplaceConfig, saveMarketplaceConfig, saveMarketplaceAdCampaigns, recordMarketplaceAdEvent, type ManualPaymentRequest, type SellerVerificationSubmission } from './lib/marketplace';

import { 
  SUPPORTED_COUNTRIES, 
  CATEGORIES, 
  DEFAULT_SELLER_PLANS,
  DEFAULT_PROMOTION_PACKAGES,
} from './data/mockData';
import { 
  Product, 
  CartItem,
  CountryHub, 
  AppNotification,
  SellerSubscription,
  SellerPlanConfig,
  PromotionPackage,
  AdBannerCampaign,
  MonetizationTransaction,
  DiasDealFeeConfig
} from './types';
import { 
  LayoutGrid, 
  List, 
  Signal, 
  Wifi, 
  Battery, 
  Bookmark, 
  CheckCircle2, 
  RotateCw, 
  SlidersHorizontal,
  ShieldCheck,
  Bell,
  MessageCircle,
  TrendingDown,
  X,
  MapPin,
  Clock,
  Globe,
  Share2,
  Copy,
  Crown,
  Sparkles,
  ChevronRight,
  Info,
  User,
  UploadCloud,
  Package
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'saved' | 'sell' | 'messages' | 'profile' | 'orders'>('home');
  const [activeCountry, setActiveCountry] = useState<CountryHub>(SUPPORTED_COUNTRIES[0]);
  const [activeCity, setActiveCity] = useState<string>('All Nigeria');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('');
  const [isListView, setIsListView] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [initialConversationId, setInitialConversationId] = useState<string | null>(null);

  // Public profile page (any buyer/seller, or 'me' for the signed-in user)
  const [viewedUserId, setViewedUserId] = useState<string | null>(null);
  const [profileReturnProduct, setProfileReturnProduct] = useState<Product | null>(null);

  // Language state with auto-detection
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>('en');

  useEffect(() => {
    const detected = detectBrowserLanguage();
    setCurrentLanguage(detected);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    const token = url.searchParams.get('token');
    if (url.pathname.endsWith('/verify-email') && token) {
      verifyDiasEmail(token)
        .then((result) => alert(result.message || 'Your email has been verified.'))
        .catch((error) => alert(error instanceof Error ? error.message : 'Email verification failed.'))
        .finally(() => window.history.replaceState({}, '', '/'));
    } else if (url.pathname.endsWith('/reset-password') && token) {
      setResetPasswordToken(token);
    } else if (url.pathname === '/payment/callback') {
      const reference = url.searchParams.get('reference') || url.searchParams.get('trxref');
      if (reference) {
        verifyDiasPayment(reference)
          .then((result) => {
            window.history.replaceState({}, '', '/');
            if (result.status === 'success') {
              setCartItems([]);
              setIsCartOpen(false);
              setActiveTab('orders');
              alert('Payment confirmed. Your order has been sent to the seller.');
            } else {
              setIsCartOpen(true);
              alert('Payment is not yet confirmed. Your cart is still available; you can retry checkout.');
            }
          })
          .catch((error) => {
            window.history.replaceState({}, '', '/');
            setIsCartOpen(true);
            alert(error instanceof Error ? error.message : 'We could not verify your payment yet. Your cart has been kept.');
          });
      } else {
        window.history.replaceState({}, '', '/');
      }
    }
  }, []);

  const t = useMemo(() => getTranslations(currentLanguage), [currentLanguage]);

  // Price Range Slider Filter state
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(70000000);
  const [isPriceFilterOpen, setIsPriceFilterOpen] = useState<boolean>(false);

  // Pull to refresh state
  const [pullDistance, setPullDistance] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshToast, setRefreshToast] = useState<string | null>(null);
  const [startY, setStartY] = useState(0);

  // User saved ads & products list
  const [products, setProducts] = useState<Product[]>([]);
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);
  const [priceAlertListingIds, setPriceAlertListingIds] = useState<string[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [adminOrderDisputes, setAdminOrderDisputes] = useState<any[]>([]);
  const [adminSellerPayouts, setAdminSellerPayouts] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Admin role & panel state
  const [accountProfile, setAccountProfile] = useState<DiasporaAccountProfile | null>(null);
  const [paymentRequests, setPaymentRequests] = useState<ManualPaymentRequest[]>([]);
  const [sellerVerifications, setSellerVerifications] = useState<SellerVerificationSubmission[]>([]);
  const isAdmin = accountProfile?.role === 'admin';

  useEffect(() => {
    try {
      return subscribeToDiasAccount((_user, profile) => setAccountProfile(profile), (error) => {
        console.error('Dias Cloudflare account session error:', error);
      });
    } catch (error) {
      console.error('Dias Cloudflare session could not start:', error);
    }
  }, []);

  // Selling privileges follow the live, admin-controlled Dias account profile.
  useEffect(() => {
    setAccountStatus(
      accountProfile?.role === 'admin' || accountProfile?.sellerVerificationStatus === 'approved'
        ? 'approved'
        : 'pending_review',
    );
  }, [accountProfile?.role, accountProfile?.sellerVerificationStatus]);

  useEffect(() => {
    try {
      return subscribeMarketplaceListings(accountProfile?.uid || null, (items) => {
        setProducts(items);
      }, (error) => {
        console.error('Marketplace listings could not be loaded:', error);
      }, isAdmin);
    } catch (error) {
      console.error('Marketplace listing feed could not start:', error);
    }
  }, [accountProfile?.uid, isAdmin]);
  
  useEffect(() => {
    if (!accountProfile?.uid) {
      setSavedProductIds([]);
      return;
    }
    return subscribeSavedListingIds(accountProfile.uid, setSavedProductIds, (error) => {
      console.error('Saved listings could not be loaded:', error);
    });
  }, [accountProfile?.uid]);

  useEffect(() => {
    if (!accountProfile?.uid) {
      setNotifications([]);
      return;
    }
    return subscribeDiasNotifications(setNotifications, (error) => {
      console.error('Dias notifications could not be loaded:', error);
    });
  }, [accountProfile?.uid]);

  useEffect(() => {
    if (!accountProfile?.uid) {
      setOrders([]);
      setOrdersLoading(false);
      return;
    }
    setOrdersLoading(true);
    return subscribeDiasOrders(accountProfile.uid, (items) => {
      setOrders(items);
      setOrdersLoading(false);
    }, (error) => {
      console.error('Dias orders could not be loaded:', error);
      setOrdersLoading(false);
    });
  }, [accountProfile?.uid]);

  useEffect(() => {
    if (!accountProfile?.uid) {
      setSellerAnalytics(null);
      setIsAnalyticsLoading(false);
      return;
    }
    setIsAnalyticsLoading(true);
    return subscribeSellerAnalytics(accountProfile.uid, (data) => {
      setSellerAnalytics(data);
      setIsAnalyticsLoading(false);
    }, (error) => {
      console.error('Seller analytics could not be loaded:', error);
      setIsAnalyticsLoading(false);
    });
  }, [accountProfile?.uid]);

  useEffect(() => {
    if (!accountProfile?.uid) {
      setPriceAlertListingIds([]);
      return;
    }
    return subscribePriceAlertIds(accountProfile.uid, setPriceAlertListingIds, (error) => {
      console.error('Price alerts could not be loaded:', error);
    });
  }, [accountProfile?.uid]);

  useEffect(() => {
    if (!accountProfile?.uid) {
      setCartItems([]);
      return;
    }
    return subscribeCart(accountProfile.uid, setCartItems, (error) => {
      console.error('Dias cart could not be loaded:', error);
    });
  }, [accountProfile?.uid]);



  useEffect(() => {
    if (!isAdmin) {
      setTransactions([]);
      return;
    }
    try {
      return subscribePlatformTransactions(setTransactions, (error) => {
        console.error('Platform revenue ledger could not be loaded:', error);
      });
    } catch (error) {
      console.error('Platform revenue ledger could not start:', error);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setAdminOrderDisputes([]);
      return;
    }
    return subscribeAdminDiasOrderDisputes(setAdminOrderDisputes, (error) => {
      console.error('Dias order disputes could not be loaded:', error);
    });
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setAdminSellerPayouts([]);
      return;
    }
    return subscribeAdminSellerPayouts(setAdminSellerPayouts, (error) => {
      console.error('Seller payout queue could not be loaded:', error);
    });
  }, [isAdmin]);

  useEffect(() => {
    if (!accountProfile?.uid) {
      setSellerTransactions([]);
      return;
    }
    return subscribeMyTransactions(accountProfile.uid, setSellerTransactions, (error) => {
      console.error('Seller billing history could not be loaded:', error);
    });
  }, [accountProfile?.uid]);

  useEffect(() => {
    if (!isAdmin) {
      setPaymentRequests([]);
      return;
    }
    try {
      return subscribePendingPaymentRequests(setPaymentRequests, (error) => {
        console.error('Manual payment queue could not be loaded:', error);
      });
    } catch (error) {
      console.error('Manual payment queue could not start:', error);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) {
      setSellerVerifications([]);
      return;
    }
    try {
      return subscribePendingSellerVerifications(setSellerVerifications, (error) => {
        console.error('Seller verification queue could not be loaded:', error);
      });
    } catch (error) {
      console.error('Seller verification queue could not start:', error);
    }
  }, [isAdmin]);


  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);

  // Account Review & Verification State
  const [accountStatus, setAccountStatus] = useState<'approved' | 'pending_review'>('pending_review');

  // Notifications & Interacted Sellers Retention State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifyInteractedSellers, setNotifyInteractedSellers] = useState(true);
  const [interactedSellerIds, setInteractedSellerIds] = useState<string[]>([]);
  const [shareProfileToast, setShareProfileToast] = useState<string | null>(null);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);
  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  // Profile Upgrade state
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    isPhoneVerified: false,
    idType: '',
    idNumber: '',
    isIdVerified: false,
    address: '',
    profileImage: '',
    profession: '',
    bio: '',
    gpsCoords: '',
  });

  useEffect(() => {
    if (!accountProfile) {
      setProfileData({ name: '', phone: '', isPhoneVerified: false, idType: '', idNumber: '', isIdVerified: false, address: '', profileImage: '', profession: '', bio: '', gpsCoords: '' });
      return;
    }
    setProfileData(previous => ({
      ...previous,
      name: accountProfile.displayName || '',
      phone: accountProfile.phone || '',
      address: accountProfile.address || '',
      profileImage: accountProfile.photoURL || '',
      profession: accountProfile.profession || '',
      bio: accountProfile.bio || '',
      isPhoneVerified: false,
      isIdVerified: accountProfile.sellerVerificationStatus === 'approved',
    }));
  }, [accountProfile]);
  const viewedUser: PublicUser | null = useMemo(() => {
    if (!viewedUserId) return null;
    if (viewedUserId === CURRENT_USER_ID) {
      return userFromAccount(profileData, products.filter(p => p.seller.id === accountProfile?.uid), undefined, undefined, accountProfile?.uid || '');
    }
    const match = products.find((p) => p.seller.id === viewedUserId);
    return match ? userFromSeller(match.seller) : null;
  }, [viewedUserId, products, profileData, accountProfile?.uid]);

  const openProfile = (userId: string, fromProduct: Product | null = null) => {
    setProfileReturnProduct(fromProduct);
    setSelectedProduct(null);
    setViewedUserId(userId);
    window.scrollTo({ top: 0 });
  };

  const closeProfile = () => {
    setViewedUserId(null);
    if (profileReturnProduct) {
      setSelectedProduct(profileReturnProduct);
      setProfileReturnProduct(null);
    }
    window.scrollTo({ top: 0 });
  };

  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSuccessMessage, setProfileSuccessMessage] = useState<string | null>(null);

  // Modals
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isPostAdOpen, setIsPostAdOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // Dedicated authentication URLs can be opened directly or shared.
  useEffect(() => {
    const syncAuthRoute = () => {
      const path = window.location.pathname;
      setIsAuthOpen(path === '/sign-in' || path === '/sign-up');
      setIsCompleteRegOpen(path === '/complete-registration');
    };
    syncAuthRoute();
    window.addEventListener('popstate', syncAuthRoute);
    return () => window.removeEventListener('popstate', syncAuthRoute);
  }, []);
  const [isCompleteRegOpen, setIsCompleteRegOpen] = useState(false);
  const [completeRegEmail, setCompleteRegEmail] = useState('');
  const [resetPasswordToken, setResetPasswordToken] = useState<string | null>(null);

  // Monetization & Freemium Marketplace state
  const [sellerPlans, setSellerPlans] = useState<SellerPlanConfig[]>(DEFAULT_SELLER_PLANS);
  const [promotionPackages, setPromotionPackages] = useState<PromotionPackage[]>(DEFAULT_PROMOTION_PACKAGES);
  const [diasDealFees, setDiasDealFees] = useState<DiasDealFeeConfig>({ buyerFeePercent: 0, buyerFeeFixedMinor: 0 });
  const [diasDealRevenue, setDiasDealRevenue] = useState<{ serviceFeeMinor: number; paidCheckouts: number } | null>(null);
  const [adCampaigns, setAdCampaigns] = useState<AdBannerCampaign[]>([]);
  const [transactions, setTransactions] = useState<MonetizationTransaction[]>([]);
  const [sellerTransactions, setSellerTransactions] = useState<MonetizationTransaction[]>([]);
  const [sellerAnalytics, setSellerAnalytics] = useState<any | null>(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [sellerSubscription, setSellerSubscription] = useState<SellerSubscription>({
    planId: 'plan-free',
    tier: 'free',
    name: 'Free Basic Seller',
    billingInterval: 'monthly',
    pricePaid: 0,
    currency: '₦',
    listingLimit: 5,
    boostsRemaining: 0,
    renewalDate: '',
    status: 'active',
  });
  useEffect(() => {
    if (!accountProfile?.uid) {
      setSellerSubscription({
        planId: 'plan-free',
        tier: 'free',
        name: 'Free Basic Seller',
        billingInterval: 'monthly',
        pricePaid: 0,
        currency: '₦',
        listingLimit: 5,
        boostsRemaining: 0,
        renewalDate: '',
        status: 'active',
      });
      return;
    }
    return subscribeSellerSubscription(accountProfile.uid, (saved) => {
      if (!saved) {
        setSellerSubscription({
          planId: 'plan-free',
          tier: 'free',
          name: 'Free Basic Seller',
          billingInterval: 'monthly',
          pricePaid: 0,
          currency: '₦',
          listingLimit: 5,
          boostsRemaining: 0,
          renewalDate: '',
          status: 'active',
        });
        return;
      }
      setSellerSubscription(saved as SellerSubscription);
    }, (error) => console.error('Seller subscription could not be loaded:', error));
  }, [accountProfile?.uid]);

  const [isPromoteModalOpen, setIsPromoteModalOpen] = useState(false);
  const [selectedProductToPromote, setSelectedProductToPromote] = useState<Product | null>(null);
  const [isPlansModalOpen, setIsPlansModalOpen] = useState(false);

  useEffect(() => {
    return subscribeMarketplaceConfig((config) => {
      if (Array.isArray(config.sellerPlans) && config.sellerPlans.length) setSellerPlans(config.sellerPlans);
      if (Array.isArray(config.promotionPackages) && config.promotionPackages.length) setPromotionPackages(config.promotionPackages);
      if (config.diasDealFees) setDiasDealFees(config.diasDealFees);
      setDiasDealRevenue(config.diasDealRevenue || null);
      setAdCampaigns(Array.isArray(config.adCampaigns) ? config.adCampaigns : []);
    }, (error) => {
      console.error('Marketplace configuration could not be loaded:', error);
    });
  }, [isAdmin]);

  const activeAdCampaignId = adCampaigns.find(campaign => campaign.status === 'active')?.id || '';
  useEffect(() => {
    if (activeAdCampaignId) {
      void recordMarketplaceAdEvent(activeAdCampaignId, 'impression').catch((error) => {
        console.error('Ad impression could not be recorded:', error);
      });
    }
  }, [activeAdCampaignId]);

  const [currentTime, setCurrentTime] = useState(() => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const triggerRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setPullDistance(56);
    try {
      const refreshed = await refreshMarketplaceListings(accountProfile?.uid || null, isAdmin);
      setProducts(refreshed);
      setRefreshToast('Listings refreshed from Dias marketplace.');
      window.setTimeout(() => setRefreshToast(null), 2500);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Listings could not be refreshed.');
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isRefreshing) return;
    const container = document.getElementById('ads-scroll-area');
    if (!container || container.scrollTop <= 5) {
      setStartY(e.touches[0].clientY);
      setIsPulling(true);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || isRefreshing) return;
    const delta = e.touches[0].clientY - startY;
    if (delta > 0) {
      const distance = Math.min(80, delta * 0.45);
      setPullDistance(distance);
    }
  };

  const handleTouchEnd = () => {
    if (!isPulling) return;
    setIsPulling(false);
    if (pullDistance >= 48) {
      triggerRefresh();
    } else {
      setPullDistance(0);
    }
  };

  useEffect(() => {
    const updateTime = () => {
      const d = new Date();
      setCurrentTime(d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: false }));
    };
    updateTime();
    const timer = setInterval(updateTime, 30000);
    return () => clearInterval(timer);
  }, []);

  const isFrontPage = !selectedCategoryId;

  // Extract unique paid promoted advertisers whose profiles get showcased at the top of the front page
  const paidPromotedAdvertisers = useMemo(() => {
    const sellersMap = new Map<string, {
      id: string;
      seller: NonNullable<Product['seller']>;
      promotedCount: number;
      topProduct: Product;
      categoryNames: string[];
    }>();

    products.forEach((p) => {
      if ((p.isPromoted || p.isPaidPromotion) && p.seller && (p.status === 'approved' || !p.status)) {
        const existing = sellersMap.get(p.seller.id);
        if (existing) {
          existing.promotedCount += 1;
          if (!existing.categoryNames.includes(p.categoryName)) {
            existing.categoryNames.push(p.categoryName);
          }
        } else {
          sellersMap.set(p.seller.id, {
            id: p.seller.id,
            seller: p.seller,
            promotedCount: 1,
            topProduct: p,
            categoryNames: [p.categoryName],
          });
        }
      }
    });

    return Array.from(sellersMap.values());
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (item.status && item.status !== 'approved') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesDesc = item.description.toLowerCase().includes(q);
        const matchesCat = item.categoryName.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCat) return false;
      }

      if (selectedCategoryId === 'trending') {
        // Trending is a dedicated discovery feed, not the paid-only homepage showcase.
      } else if (selectedCategoryId && selectedCategoryId !== 'post-ad') {
        if (item.categoryId !== selectedCategoryId) return false;
      } else {
        // The homepage showcase is reserved for paid promotions.
        const isPaid = item.isPromoted || item.isPaidPromotion;
        if (!isPaid) return false;
      }

      if (selectedSubcategory && item.subcategory?.toLowerCase() !== selectedSubcategory.toLowerCase()) return false;

      if (item.price < minPrice || item.price > maxPrice) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      if (selectedCategoryId === 'trending') {
        const aTrend = (a.isTrending ? 1000000 : 0) + (a.viewsCount || 0) + (a.likesCount || 0) * 3;
        const bTrend = (b.isTrending ? 1000000 : 0) + (b.viewsCount || 0) + (b.likesCount || 0) * 3;
        return bTrend - aTrend;
      }
      const aScore = (a.isPromoted || a.isPaidPromotion) ? 1 : 0;
      const bScore = (b.isPromoted || b.isPaidPromotion) ? 1 : 0;
      return bScore - aScore;
    });
  }, [products, searchQuery, selectedCategoryId, selectedSubcategory, minPrice, maxPrice]);

  const handleTogglePriceAlert = async (listingId: string) => {
    if (!accountProfile?.uid) {
      setIsAuthOpen(true);
      return;
    }
    const enabled = !priceAlertListingIds.includes(listingId);
    try {
      await setListingPriceAlert(listingId, enabled);
      setPriceAlertListingIds(previous => enabled ? [...previous, listingId] : previous.filter(id => id !== listingId));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Price alert could not be updated.');
    }
  };

  const handleReportListing = async (listingId: string, reason: string, details: string) => {
    if (!accountProfile?.uid) {
      setIsAuthOpen(true);
      throw new Error('Sign in to report a listing.');
    }
    await reportMarketplaceListing(listingId, reason, details);
  };

  const handleAddToCart = async (listingId: string) => {
    if (!accountProfile?.uid) {
      window.history.pushState({}, '', '/sign-in');
      setIsAuthOpen(true);
      return;
    }
    if (!accountProfile.profileCompleted) {
      setCompleteRegEmail(accountProfile.email);
      setIsCompleteRegOpen(true);
      return;
    }
    try {
      await addListingToCart(listingId);
      setIsCartOpen(true);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'This listing could not be added to your basket.');
    }
  };

  const handleRemoveCartItem = async (listingId: string) => {
    try {
      await removeCartListing(listingId);
      setCartItems(previous => previous.filter(item => item.product.id !== listingId));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'This basket item could not be removed.');
    }
  };

  const handleClearCart = async () => {
    try {
      await clearDiasCart();
      setCartItems([]);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Your basket could not be cleared.');
    }
  };

  const handleUpdateOrder = async (orderId: string, status: 'accepted' | 'rejected' | 'cancelled' | 'completed') => {
    try {
      await updateDiasOrder(orderId, status);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Order status could not be updated.');
    }
  };
  const handleUpdateOrderDelivery = async (orderId: string, status: 'preparing' | 'shipped' | 'delivered' | 'collected') => {
    try {
      await updateDiasOrderDelivery(orderId, status);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Delivery update could not be saved.');
    }
  };

  const handleOpenOrderDispute = async (orderId: string, reason: string, details: string) => {
    try {
      await openDiasOrderDispute(orderId, reason, details);
      alert('Your dispute has been submitted to Dias Support. The order cannot be completed while it is under review.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Your dispute could not be submitted.');
      throw error;
    }
  };

  const handleReviewOrderDispute = async (disputeId: string, status: 'reviewing' | 'resolved_buyer' | 'resolved_seller') => {
    const resolutionNote = status === 'resolved_buyer'
      ? 'Resolved in buyer’s favour. A refund has been requested through Paystack.'
      : status === 'resolved_seller'
        ? 'Resolved in seller’s favour after Dias Support review.'
        : '';
    try {
      await reviewDiasOrderDispute(disputeId, status, resolutionNote);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'The dispute decision could not be saved.');
    }
  };

  const handleReviewSellerPayout = async (payoutId: string, action: 'approve' | 'reject' | 'finalize' | 'verify', value = '') => {
    try {
      const result = await reviewAdminSellerPayout(payoutId, action, value);
      if (action === 'approve') alert(result.status === 'otp' ? 'Paystack requires an OTP to continue this payout. Complete the OTP step in the admin payout queue.' : 'Payout initiated. Dias will update the status when Paystack confirms the transfer.');
      if (action === 'reject') alert('Payout request rejected and the seller balance has been returned to available funds.');
      if (action === 'finalize') alert('Paystack OTP submitted. The transfer is now awaiting its final status.');
      if (action === 'verify') alert('Paystack transfer status refreshed: ' + result.status + '.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Payout action could not be completed.');
    }
  };

  const handleCreateOrder = async () => {
    if (!accountProfile?.uid) {
      window.history.pushState({}, '', '/sign-in');
      setIsAuthOpen(true);
      throw new Error('Sign in before placing an order.');
    }
    if (!accountProfile.profileCompleted) {
      setCompleteRegEmail(accountProfile.email);
      setIsCompleteRegOpen(true);
      throw new Error('Complete your Dias profile before placing an order.');
    }
    const result = await createDiasOrder();
    if (!result.authorizationUrl || !result.reference) {
      throw new Error('Secure checkout could not be opened. Your cart has not been cleared.');
    }
    return { reference: result.reference, serviceFeeMinor: result.serviceFeeMinor, amountMinor: result.amountMinor, authorizationUrl: result.authorizationUrl };
  };

  const toggleBookmark = async (id: string) => {
    if (!accountProfile?.uid) {
      setIsAuthOpen(true);
      return;
    }
    const alreadySaved = savedProductIds.includes(id);
    try {
      await setSavedListing(id, !alreadySaved);
      setSavedProductIds((previous) => alreadySaved ? previous.filter(x => x !== id) : [...previous, id]);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Your saved listings could not be updated.');
    }
  };

  const handleAddProduct = async (newProd: Partial<Product>) => {
    if (!accountProfile) {
      window.history.pushState({}, '', '/sign-in');
      setIsAuthOpen(true);
      return;
    }
    if (!accountProfile.profileCompleted) {
      setCompleteRegEmail(accountProfile.email);
      setIsCompleteRegOpen(true);
      return;
    }
    if (accountStatus !== 'approved') {
      alert('Your account is currently under review by admin moderation. Once approved, you can post products.');
      return;
    }

    try {
      const createdProduct = {
        ...newProd,
        seller: {
          ...newProd.seller!,
          id: accountProfile.uid,
          storeName: accountProfile.displayName || newProd.seller?.storeName || 'Dias Seller',
        },
        status: 'pending',
        isPromoted: false,
        isPaidPromotion: false,
      } as Product;
      const { id: _temporaryId, ...listingData } = createdProduct;
      const listingId = await createMarketplaceListing(listingData, accountProfile.uid);

      void listingId;
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Your advert could not be submitted. Please try again.');
    }
  };

  const handleApproveProduct = async (productId: string) => {
    if (!isAdmin) return;
    try {
      await moderateMarketplaceListing(productId, 'approved');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'The listing could not be approved.');
    }
  };

  const handleRejectProduct = async (productId: string) => {
    if (!isAdmin) return;
    try {
      await moderateMarketplaceListing(productId, 'rejected');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'The listing could not be rejected.');
    }
  };

  const handleReviewSellerVerification = async (submission: SellerVerificationSubmission, decision: 'approved' | 'rejected') => {
    if (!isAdmin) return;
    try {
      await reviewSellerVerification(submission, decision);
      alert(decision === 'approved' ? 'Seller verified. Selling privileges are now active.' : 'Seller verification rejected.');
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Seller verification could not be reviewed.');
    }
  };

  const handleReviewPaymentRequest = async (request: ManualPaymentRequest, status: 'approved' | 'rejected') => {
    if (!isAdmin) return;
    try {
      if (status === 'approved') {
        if (request.purpose === 'listing_promotion') {
          const pkg = promotionPackages.find((item) => item.id === request.packageId);
          if (!pkg) throw new Error('The promotion package no longer exists. Update the package before approving this payment.');
          await approveManualPaymentRequest(request, { kind: 'promotion', pkg });
        } else {
          const plan = sellerPlans.find((item) => item.id === request.packageId);
          if (!plan) throw new Error('The seller plan no longer exists. Update the plan before approving this payment.');
          const interval = request.packageName.toLowerCase().includes('(annual)') ? 'annual' : 'monthly';
          await approveManualPaymentRequest(request, { kind: 'subscription', plan, interval });
        }
      } else {
        await reviewManualPaymentRequest(request.id, status);
      }
      setPaymentRequests((prev) => prev.filter((item) => item.id !== request.id));
      if (status === 'approved') {
        alert('Payment confirmed. The paid service has been activated.');
      } else {
        alert('Payment request rejected. The seller can see the request status in their account.');
      }
    } catch (error) {
      alert(error instanceof Error ? error.message : 'The payment request could not be reviewed.');
    }
  };

  // Monetization Handlers
  const handleOpenPromoteModal = (product: Product) => {
    setSelectedProductToPromote(product);
    setIsPromoteModalOpen(true);
  };

  const handleActivatePromotion = async (
    product: Product,
    pkg: PromotionPackage,
    paymentMethod: 'subscription_credit' | 'bank_transfer'
  ) => {
    if (paymentMethod !== 'subscription_credit') return;
    if (!accountProfile?.uid) throw new Error('Please sign in before using a promotion credit.');

    await activatePromotionWithSellerCredit(product.id, accountProfile.uid, pkg);
    await refreshMarketplaceListings(accountProfile.uid, isAdmin).then(setProducts);

  };

  const handleUpgradeSubscription = async (plan: SellerPlanConfig, interval: 'monthly' | 'annual') => {
    const price = interval === 'monthly' ? plan.priceMonthly : plan.priceAnnual;
    if (price > 0) {
      throw new Error('Paid plans are activated only after an administrator confirms your bank transfer.');
    }
    await selectFreeSellerPlan();
  };

  const handleTogglePauseProduct = async (productId: string) => {
    const product = products.find(item => item.id === productId);
    if (!product) return;
    const status = product.status === 'paused' ? 'approved' : 'paused';
    try {
      await updateMarketplaceListing(productId, { status });
      if (accountProfile?.uid) setProducts(await refreshMarketplaceListings(accountProfile.uid, isAdmin));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Listing status could not be updated.');
    }
  };

  const handleMarkProductAsSold = async (productId: string) => {
    try {
      await updateMarketplaceListing(productId, { status: 'sold' });
      if (accountProfile?.uid) setProducts(await refreshMarketplaceListings(accountProfile.uid, isAdmin));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Listing could not be marked as sold.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteMarketplaceListing(productId);
      if (accountProfile?.uid) setProducts(await refreshMarketplaceListings(accountProfile.uid, isAdmin));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Listing could not be deleted.');
    }
  };

  const handleAdClick = (campaignId: string) => {
    void recordMarketplaceAdEvent(campaignId, 'click').then(() => {
      setAdCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, clicks: c.clicks + 1 } : c));
    }).catch((error) => {
      console.error('Ad click could not be recorded:', error);
    });
  };

  const handleUpdateSellerPlans = (plans: SellerPlanConfig[]) => {
    void saveMarketplaceConfig({ sellerPlans: plans }).then(() => setSellerPlans(plans)).catch((error) => {
      alert(error instanceof Error ? error.message : 'Seller plans could not be saved.');
    });
  };

  const handleUpdatePromotionPackages = (packages: PromotionPackage[]) => {
    void saveMarketplaceConfig({ promotionPackages: packages }).then(() => setPromotionPackages(packages)).catch((error) => {
      alert(error instanceof Error ? error.message : 'Promotion packages could not be saved.');
    });
  };

  const handleUpdateDiasDealFees = (fees: DiasDealFeeConfig) => {
    void saveMarketplaceConfig({ diasDealFees: fees }).then(() => setDiasDealFees(fees)).catch((error) => {
      alert(error instanceof Error ? error.message : 'Dias Deal fee settings could not be saved.');
    });
  };

  const handleUpdateAdCampaigns = (campaigns: AdBannerCampaign[]) => {
    void saveMarketplaceAdCampaigns(campaigns).then(() => setAdCampaigns(campaigns)).catch((error) => {
      alert(error instanceof Error ? error.message : 'Ad campaigns could not be saved.');
    });
  };

  const savedProducts = useMemo(() => {
    return products.filter((p) => savedProductIds.includes(p.id));
  }, [products, savedProductIds]);

  const pendingCount = products.filter(p => p.status === 'pending').length;
  const isRtl = currentLanguage === 'ar';
  const isNativeApk = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('native_apk') === '1' || Boolean((window as unknown as { DiasporaNative?: unknown }).DiasporaNative);
  }, []);

  const handleStartConversation = async (product: Product, firstMessage: string) => {
    if (!accountProfile?.uid) {
      window.history.pushState({}, '', '/sign-in');
      setIsAuthOpen(true);
      throw new Error('Please sign in to message this seller.');
    }
    if (!accountProfile.profileCompleted) {
      setCompleteRegEmail(accountProfile.email);
      setIsCompleteRegOpen(true);
      throw new Error('Complete your Dias profile before messaging sellers.');
    }
    const conversationId = await openMarketplaceConversation(
      product,
      accountProfile.uid,
      accountProfile.displayName || 'Dias member',
    );
    if (firstMessage.trim()) {
      await sendMarketplaceMessage(conversationId, accountProfile.uid, firstMessage);
    }
    setInitialConversationId(conversationId);
    setSelectedProduct(null);
    setActiveTab('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPostAd = () => {
    if (!accountProfile?.uid) {
      window.history.pushState({}, '', '/sign-in');
      setIsAuthOpen(true);
      return;
    }
    if (!accountProfile.profileCompleted) {
      setCompleteRegEmail(accountProfile.email);
      setIsCompleteRegOpen(true);
      return;
    }
    if (accountStatus !== 'approved') {
      alert('Your seller verification is still under review. You can continue browsing and buying; posting listings unlocks after approval.');
      return;
    }
    setIsPostAdOpen(true);
  };

  return (
    <div className={isNativeApk ? 'min-h-screen bg-[#F7F7F5] selection:bg-[#FF6600] selection:text-white' : 'min-h-screen bg-[#F7F7F5] selection:bg-[#FF6600] selection:text-white'}>
      <div 
        dir={isRtl ? 'rtl' : 'ltr'}
        className={isNativeApk
          ? 'w-full bg-[#F7F7F5] min-h-screen flex flex-col relative'
          : 'w-full max-w-none bg-[#F7F7F5] min-h-screen flex flex-col relative'}
      >
        {/* Account Status Review Banner */}
        {accountProfile && accountStatus === 'pending_review' && (
          <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between shadow-inner">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 animate-spin shrink-0" />
              <span>{accountProfile?.sellerVerificationStatus === 'not_submitted' ? 'Complete identity verification to unlock selling — buying and browsing remain available.' : 'Seller verification pending — buying and browsing remain available.'}</span>
            </div>

          </div>
        )}



        {selectedProduct ? (
          <ProductDetailScreen
            product={selectedProduct}
            onBack={() => setSelectedProduct(null)}
            isBookmarked={savedProductIds.includes(selectedProduct.id)}
            onToggleBookmark={toggleBookmark}
            allProducts={products}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onViewSeller={(seller) =>
              openProfile(isCurrentUserProduct(selectedProduct, accountProfile?.uid) ? CURRENT_USER_ID : seller.id, selectedProduct)
            }
            onStartConversation={handleStartConversation}
            onAddToCart={handleAddToCart}
            isPriceAlertActive={priceAlertListingIds.includes(selectedProduct.id)}
            onTogglePriceAlert={handleTogglePriceAlert}
            onReportListing={handleReportListing}
            t={t}
            currentLanguage={currentLanguage}
          />
        ) : viewedUser ? (
          <UserProfileScreen
            user={viewedUser}
            products={products}
            isOwnProfile={viewedUserId === CURRENT_USER_ID}
            onBack={closeProfile}
            onSelectProduct={(p) => setSelectedProduct(p)}
            onMessage={() => {
              setViewedUserId(null);
              setProfileReturnProduct(null);
              setActiveTab('messages');
              window.scrollTo({ top: 0 });
            }}
            onEditProfile={() => {
              setViewedUserId(null);
              setProfileReturnProduct(null);
              setActiveTab('profile');
              setIsEditingProfile(true);
            }}
            onManageListings={() => {
              setViewedUserId(null);
              setProfileReturnProduct(null);
              setActiveTab('profile');
              window.scrollTo({ top: 0 });
            }}
          />
        ) : (
          <div 
            id="ads-scroll-area"
            className="flex-1 pb-20 relative"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {refreshToast && (
              <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900/95 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-3">
                <CheckCircle2 className="w-4 h-4 text-[#FF6600]" />
                <span>{refreshToast}</span>
              </div>
            )}

            <Header
              activeCountry={activeCountry}
              activeCity={activeCity}
              onOpenLocationModal={() => setIsLocationModalOpen(true)}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              onOpenPostAd={() => {
                handleOpenPostAd();
              }}
              onSelectNiche={() => setSelectedCategoryId('trending')}
              onHowToSell={() => {
                handleOpenPostAd();
              }}
              onApplyJob={() => setSelectedCategoryId('services')}
              onHowToBuy={() => alert('Choose Direct Deal to arrange payment with the seller, or Dias Deal to check out through Dias. Review the payment and delivery terms shown before you proceed.')}
              onNavigateTab={(tab) => { setActiveTab(tab); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              onSelectCategory={(categoryId) => { setSelectedCategoryId(categoryId); setSelectedSubcategory(''); setActiveTab('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              currentLanguage={currentLanguage}
              onLanguageChange={setCurrentLanguage}
              searchPlaceholder={t.searchPlaceholder}
              unreadNotificationsCount={unreadNotificationsCount}
              cartItemCount={cartItems.reduce((sum, item) => sum + item.quantity, 0)}
              onOpenCart={() => {
                if (!accountProfile?.uid) { setIsAuthOpen(true); return; }
                setIsCartOpen(true);
              }}
              onOpenNotifications={() => setIsNotificationsOpen(true)}
              onOpenAuth={() => { window.history.pushState({}, '', '/sign-in'); setIsAuthOpen(true); }}
            />

            {activeTab === 'home' && !selectedProduct && !viewedUser && (
              <Hero
                activeCity={activeCity}
                activeCountry={activeCountry.name}
                onExploreClick={() => document.getElementById('marketplace-listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                onSellClick={() => {
                  handleOpenPostAd();
                }}
              />
            )}

            <div 
              className="flex flex-col items-center justify-center overflow-hidden transition-all ease-out"
              style={{
                height: isRefreshing ? '58px' : `${pullDistance}px`,
                opacity: pullDistance > 10 || isRefreshing ? 1 : 0,
                transitionDuration: isPulling ? '0ms' : '220ms',
              }}
            >
              <div className="w-10 h-10 rounded-full bg-white shadow-lg border border-slate-200/90 flex items-center justify-center text-[#FF6600]">
                <RotateCw 
                  className={`w-5 h-5 transition-transform ${isRefreshing ? 'animate-spin' : ''}`}
                  style={{
                    transform: isRefreshing ? 'none' : `rotate(${pullDistance * 4}deg)`
                  }}
                />
              </div>
              <span className="text-[10px] font-bold text-slate-500 mt-1">
                {isRefreshing ? t.updating : pullDistance >= 48 ? t.releaseToRefresh : t.pullToRefresh}
              </span>
            </div>

            {activeTab === 'home' && (
              <>
                {/* Top of Front Page: Featured Promoted Advertisers Profile Spotlight */}
                {isFrontPage && paidPromotedAdvertisers.length > 0 && (
                  <div className="mx-3.5 mt-2.5 mb-2 bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-50/80 border border-amber-200/90 rounded-2xl p-3 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-[#FF6600] to-amber-500 flex items-center justify-center text-white shadow-2xs">
                          <Crown className="w-3.5 h-3.5 fill-white/20" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-xs font-black text-slate-900 tracking-tight">
                              Promoted Advertisers
                            </h3>
                            <span className="bg-gradient-to-r from-amber-500 to-[#FF6600] text-white text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shadow-2xs">
                              VIP Top
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-600 font-medium">
                            Verified profiles with active front-page promotional ads
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] font-extrabold text-[#FF6600] bg-orange-100/80 px-2 py-0.5 rounded-full">
                        {paidPromotedAdvertisers.length} Featured
                      </span>
                    </div>

                    {/* Horizontal Profile Carousel */}
                    <div className="flex gap-2.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
                      {paidPromotedAdvertisers.map((advertiser) => (
                        <div
                          key={advertiser.id}
                          onClick={() => setSelectedProduct(advertiser.topProduct)}
                          className="shrink-0 w-32 bg-white rounded-xl p-2.5 border border-amber-200/90 shadow-2xs hover:shadow-md hover:border-[#FF6600] transition-all cursor-pointer flex flex-col items-center text-center group"
                        >
                          <div className="relative mb-1">
                            <img
                              src={advertiser.seller.logo}
                              alt={advertiser.seller.storeName}
                              onClick={(e) => {
                                e.stopPropagation();
                                openProfile(advertiser.seller.id);
                              }}
                              className="w-11 h-11 rounded-full object-cover ring-2 ring-amber-400 p-0.5"
                            />
                            <span className="absolute -bottom-1 -right-1 bg-amber-500 text-white p-0.5 rounded-full shadow-2xs ring-1 ring-white">
                              <Crown className="w-2.5 h-2.5" />
                            </span>
                          </div>

                          <h4 className="text-[11px] font-bold text-slate-900 truncate w-full group-hover:text-[#FF6600] transition-colors">
                            {advertiser.seller.storeName}
                          </h4>

                          <div className="flex items-center gap-1 text-[10px] text-slate-500 my-0.5">
                            <span className="text-amber-500 font-bold">★ {advertiser.seller.rating}</span>
                            <span>•</span>
                            <span>{advertiser.seller.location.countryCode === 'NG' ? '🇳🇬' : '🌍'}</span>
                          </div>

                          <span className="text-[9px] font-bold text-amber-800 bg-amber-100/70 px-1.5 py-0.5 rounded-md mt-0.5 truncate max-w-full">
                            {advertiser.categoryNames[0] || 'Top Seller'}
                          </span>

                          <button
                            type="button"
                            className="mt-2 w-full py-1 bg-[#FF6600] group-hover:bg-[#E05A00] text-white text-[10px] font-bold rounded-lg shadow-2xs cursor-pointer flex items-center justify-center gap-0.5 transition-colors"
                          >
                            <span>View Ad</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Front Page Paid Policy Notice Banner */}
                {isFrontPage && (
                  <div className="mx-3.5 mb-2 px-3 py-2 bg-slate-900 text-white rounded-xl flex items-center justify-between text-[11px] shadow-xs">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-slate-200">
                        <strong className="text-amber-300">Front Page Showcase</strong>: Reserved exclusively for paid promotions. Free listings reside in their categories below.
                      </span>
                    </div>
                  </div>
                )}

                {/* In Category View Notice Banner */}
                {!isFrontPage && (
                  <div className="mx-3.5 mb-2 px-3 py-2 bg-orange-50 border border-orange-200 rounded-xl flex items-center justify-between text-[11px] text-slate-800 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <Info className="w-4 h-4 text-[#FF6600] shrink-0" />
                      <span>
                        Showing all community listings in <strong>{CATEGORIES.find(c => c.id === selectedCategoryId)?.name || 'Category'}</strong> (free & promoted).
                      </span>
                    </div>
                    <button
                      onClick={() => setSelectedCategoryId('')}
                      className="text-[10px] font-bold text-[#FF6600] hover:underline cursor-pointer ml-2 shrink-0"
                    >
                      Show Front Page
                    </button>
                  </div>
                )}

                {isFrontPage && (
                  <CategoryGrid
                    categories={CATEGORIES}
                    selectedCategoryId={selectedCategoryId}
                    onSelectCategory={(id) => { setSelectedCategoryId(id); setSelectedSubcategory(''); }}
                    onOpenPostAd={() => handleOpenPostAd()}
                  />
                )}

                {!isFrontPage && selectedCategoryId !== 'post-ad' && (
                  <CategoryLandingPage
                    category={CATEGORIES.find(c => c.id === selectedCategoryId) || CATEGORIES[1]}
                    listingCount={selectedCategoryId === 'skills-portfolios'
                      ? 0
                      : selectedCategoryId === 'trending'
                        ? filteredProducts.length
                        : filteredProducts.length}
                    selectedSubcategory={selectedSubcategory}
                    onSelectSubcategory={setSelectedSubcategory}
                    onBack={() => { setSelectedCategoryId(''); setSelectedSubcategory(''); }}
                    isTrending={selectedCategoryId === 'trending'}
                  />
                )}

                {(isFrontPage || selectedCategoryId === 'skills-portfolios') && (
                  <SkillsPortfolioSection
                    selectedCategoryId={selectedCategoryId}
                    categoryName={CATEGORIES.find(c => c.id === selectedCategoryId)?.name || ''}
                    isAdmin={isAdmin}
                    userId={accountProfile?.uid || null}
                  />
                )}

                {/* Third-Party Sponsored Ad Banner (Prompt 6) */}
                {adCampaigns.length > 0 && adCampaigns[0].status === 'active' && (
                  <div className="px-3 py-1.5">
                    <AdBannerCard
                      campaign={adCampaigns[0]}
                      onAdClick={handleAdClick}
                    />
                  </div>
                )}

                {selectedCategoryId !== 'skills-portfolios' && <>
                <div id="marketplace-listings" className="px-3.5 py-4 flex items-center justify-between scroll-mt-24">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5">
                      {isFrontPage ? (
                        <>
                          <span>Front Page Showcase</span>
                          <span className="text-[10px] font-black text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-300">
                            Paid Only
                          </span>
                        </>
                      ) : (
                        <span>{CATEGORIES.find(c => c.id === selectedCategoryId)?.name || 'Category'} Ads</span>
                      )}
                    </h2>
                    {isRefreshing && (
                      <span className="text-[10px] font-bold text-[#FF6600] animate-pulse">
                        {t.updating}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setIsPriceFilterOpen(!isPriceFilterOpen)}
                      className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border shadow-2xs transition-all cursor-pointer active:scale-95 ${
                        minPrice > 0 || maxPrice < 70000000
                          ? 'bg-[#FF6600] text-white border-[#FF6600]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>
                        {minPrice > 0 || maxPrice < 70000000
                          ? `₦${(minPrice / 1000000).toFixed(0)}M-₦${(maxPrice / 1000000).toFixed(0)}M`
                          : 'Price'}
                      </span>
                    </button>

                    <button
                      onClick={triggerRefresh}
                      disabled={isRefreshing}
                      className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#FF6600] bg-orange-50 hover:bg-orange-100 rounded-lg border border-orange-200 shadow-2xs transition-all cursor-pointer active:scale-95"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                      <span>{t.refresh}</span>
                    </button>

                    <button
                      onClick={() => setIsListView(!isListView)}
                      className="p-1.5 text-slate-700 hover:text-slate-900 rounded-lg bg-white border border-slate-200 shadow-2xs cursor-pointer"
                    >
                      {isListView ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isPriceFilterOpen && (
                  <div className="px-3 pb-3">
                    <PriceRangeFilter
                      currentMin={minPrice}
                      currentMax={maxPrice}
                      minLimit={0}
                      maxLimit={70000000}
                      currencySymbol="₦"
                      matchingCount={filteredProducts.length}
                      onApplyRange={(min, max) => {
                        setMinPrice(min);
                        setMaxPrice(max);
                      }}
                      onReset={() => {
                        setMinPrice(0);
                        setMaxPrice(70000000);
                      }}
                      onClose={() => setIsPriceFilterOpen(false)}
                    />
                  </div>
                )}

                <div className="px-3">
                  {filteredProducts.length === 0 ? (
                    <div className="py-12 text-center text-slate-500">
                      <p className="text-sm font-semibold">{t.noAdsFound}</p>
                      <button
                        onClick={() => {
                          setSelectedCategoryId('');
                          setSearchQuery('');
                          setMinPrice(0);
                          setMaxPrice(70000000);
                        }}
                        className="mt-3 px-4 py-2 bg-[#FF6600] text-white text-xs font-bold rounded-lg cursor-pointer"
                      >
                        {t.showAllAds}
                      </button>
                    </div>
                  ) : (
                    <div className={`grid ${isListView ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4'} gap-3`}>
                      {filteredProducts.map((product) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          onSelectProduct={(p) => setSelectedProduct(p)}
                        />
                      ))}
                    </div>
                  )}
                </div>
                </>}
              </>
            )}

            {activeTab === 'saved' && (
              <div className="p-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-3">
                  <h2 className="text-base font-bold text-slate-900">{t.savedAds} ({savedProducts.length})</h2>
                  {savedProducts.length > 0 && (
                    <button
                      onClick={async () => {
                        try {
                          await Promise.all(savedProductIds.map((listingId) => setSavedListing(listingId, false)));
                          setSavedProductIds([]);
                        } catch (error) {
                          alert(error instanceof Error ? error.message : 'Saved listings could not be cleared. Please try again.');
                        }
                      }}
                      className="text-xs text-red-600 font-semibold hover:underline cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {savedProducts.length === 0 ? (
                  <div className="py-16 text-center text-slate-400">
                    <Bookmark className="w-12 h-12 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-semibold text-slate-700">No saved ads yet</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {savedProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        onSelectProduct={(p) => setSelectedProduct(p)}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'sell' && (
              <div className="p-6 text-center">
                <h2 className="text-base font-bold text-slate-900 mb-2">Sell an item on Diaspora Mall</h2>
                <p className="text-xs text-slate-600 mb-4">Post ads with verified badges and multiple product photos in seconds.</p>
                <button
                  onClick={() => {
                    handleOpenPostAd();
                  }}
                  className="px-6 py-3 bg-[#FF6600] text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                >
                  {t.postAd}
                </button>
              </div>
            )}

            {activeTab === 'orders' && (
          <OrdersScreen
            orders={orders}
            userId={accountProfile?.uid || ''}
            loading={ordersLoading}
            onUpdateStatus={handleUpdateOrder}
            onUpdateDelivery={handleUpdateOrderDelivery}
            onOpenDispute={handleOpenOrderDispute}
          />
        )}

        {activeTab === 'messages' && (
              <MessagesScreen
                userId={accountProfile?.uid || null}
                userName={accountProfile?.displayName || 'Dias member'}
                products={products}
                initialConversationId={initialConversationId}
                onInitialConversationHandled={() => setInitialConversationId(null)}
                onSelectProduct={(p) => setSelectedProduct(p)}
                onViewProfile={(sellerId) => openProfile(sellerId)}
              />
            )}

            {activeTab === 'profile' && (
              !accountProfile ? (
                <div className="min-h-[65vh] flex items-center justify-center p-5">
                  <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-sm p-7 text-center space-y-4">
                    <div className="mx-auto w-16 h-16 rounded-2xl bg-orange-100 text-[#FF6600] flex items-center justify-center"><User className="w-8 h-8" /></div>
                    <p className="text-[10px] font-extrabold tracking-[0.18em] text-[#FF6600]">YOUR DIAS ACCOUNT</p>
                    <h2 className="text-xl font-black text-slate-900">Your profile starts here</h2>
                    <p className="text-sm leading-relaxed text-slate-500">Sign in with Gmail to set up your profile, add a photo, manage your storefront, showcase your skills and connect with the Dias community.</p>
                    <button onClick={() => { window.history.pushState({}, '', '/sign-in'); setIsAuthOpen(true); }} className="w-full py-3.5 rounded-xl bg-[#FF6600] hover:bg-[#E85D00] text-white font-bold text-sm">Continue with Gmail</button>
                    <p className="text-[11px] text-slate-400">New members complete their account details after signing in.</p>
                  </div>
                </div>
              ) : (
              <div className="p-4 space-y-4">
                {profileSuccessMessage && (
                  <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl text-orange-900 text-xs font-bold flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-[#FF6600]" />
                    <span>{profileSuccessMessage}</span>
                  </div>
                )}

                {/* Unified account overview: buyer activity and seller storefront at a glance. */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">Your marketplace dashboard</h3>
                      <p className="text-[11px] text-slate-500">Manage your shopping activity and selling account in one place.</p>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400">DIAS ACCOUNT</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 text-left hover:border-orange-300 hover:bg-orange-50/40 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Package className="h-4 w-4" /></span>
                      <strong className="mt-2 block text-xl font-black tabular-nums text-slate-900">{orders.length}</strong>
                      <span className="text-[10px] font-semibold text-slate-500">Orders</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('saved')}
                      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 text-left hover:border-orange-300 hover:bg-orange-50/40 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><Bookmark className="h-4 w-4" /></span>
                      <strong className="mt-2 block text-xl font-black tabular-nums text-slate-900">{savedProducts.length}</strong>
                      <span className="text-[10px] font-semibold text-slate-500">Saved items</span>
                    </button>
                    <button
                      onClick={() => document.getElementById('seller-listings-manager')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 text-left hover:border-orange-300 hover:bg-orange-50/40 transition-colors"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-[#FF6600]"><Package className="h-4 w-4" /></span>
                      <strong className="mt-2 block text-xl font-black tabular-nums text-slate-900">{products.filter((p) => p.seller.id === accountProfile?.uid).length}</strong>
                      <span className="text-[10px] font-semibold text-slate-500">My listings</span>
                    </button>
                  </div>
                </section>

                {(products.some((p) => p.seller.id === accountProfile?.uid) || accountProfile?.sellerVerificationStatus) && (
                  <MySalesAnalytics data={sellerAnalytics} loading={isAnalyticsLoading} />
                )}

                {accountProfile?.role === 'seller' && accountProfile?.sellerVerificationStatus === 'approved' && (
                  <SellerPayoutsPanel />
                )}

                {isAdmin && (
                  <div 
                    onClick={() => setIsAdminModalOpen(true)}
                    className="p-3.5 bg-slate-900 text-white rounded-2xl shadow-lg flex items-center justify-between cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#FF6600] flex items-center justify-center text-white font-bold relative">
                        <ShieldCheck className="w-5 h-5" />
                        {pendingCount > 0 && (
                          <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                            {pendingCount}
                          </span>
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-bold">Admin Moderation Dashboard</h4>
                        <p className="text-[10px] text-slate-400">{pendingCount} pending ads awaiting review</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#FF6600]">Open →</span>
                  </div>
                )}

                <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center gap-3.5">
                  {profileData.profileImage ? (
                    <img
                      src={profileData.profileImage}
                      alt={profileData.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-[#FF6600] shadow-xs"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full border-2 border-[#FF6600] bg-orange-50 text-[#FF6600] flex items-center justify-center text-xl font-black">
                      {(profileData.name || accountProfile?.email || 'D').trim().charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <span>{profileData.name}</span>
                      <ShieldCheck className="w-4 h-4 text-[#FF6600]" />
                    </h3>
                    <p className="text-[11px] text-slate-500">{profileData.phone}</p>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold mt-1 inline-block border ${
                      accountStatus === 'approved' 
                        ? 'text-orange-800 bg-orange-50 border-orange-200' 
                        : 'text-amber-800 bg-amber-50 border-amber-200'
                    }`}>
                      {accountStatus === 'approved' ? 'Seller access approved' : accountProfile?.sellerVerificationStatus === 'not_submitted' ? 'Identity verification needed' : 'Seller verification pending'}
                    </span>
                  </div>
                  <button
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    {isEditingProfile ? t.cancel : 'Edit Profile'}
                  </button>
                </div>

                <button
                  onClick={() => openProfile(CURRENT_USER_ID)}
                  className="w-full p-3.5 bg-white rounded-2xl border border-slate-200 hover:border-orange-300 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 text-left">
                    <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#FF6600] flex items-center justify-center">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">View my public profile</h4>
                      <p className="text-[10px] text-slate-500">See your details and every ad you've posted, newest first</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                {/* SHARE PROFILE & STOREFRONT DEEP LINK CARD */}
                <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50 rounded-2xl border border-orange-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-[#FF6600] text-white flex items-center justify-center font-bold">
                        <Share2 className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-900">Share Storefront & Skills Portfolio</h4>
                        <p className="text-[10px] text-slate-600">Share your unique deep link on WhatsApp, Instagram & X</p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      const link = `${window.location.origin}/?profile=${encodeURIComponent(profileData.name.toLowerCase().replace(/\s+/g, '-'))}`;
                      if (navigator.share) {
                        navigator.share({
                          title: `${profileData.name}'s Diaspora Storefront`,
                          text: `Check out my verified storefront & skills portfolio on Diaspora Mall!`,
                          url: link,
                        }).catch(() => {});
                      } else {
                        navigator.clipboard.writeText(link);
                        setShareProfileToast('🔗 Storefront deep link copied to clipboard!');
                        setTimeout(() => setShareProfileToast(null), 3500);
                      }
                    }}
                    className="w-full py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Generate & Share Storefront Deep Link</span>
                  </button>

                  {shareProfileToast && (
                    <p className="text-[11px] font-bold text-orange-800 text-center animate-bounce">
                      {shareProfileToast}
                    </p>
                  )}
                </div>

                {/* SELLER MONETIZATION & LISTING MANAGEMENT (PROMPTS 2, 3, 4, 7) */}
                <div id="seller-listings-manager" className="pt-1 scroll-mt-20">
                  <SellerListingsManager
                    userId={accountProfile?.uid || ''}
                    products={products}
                    subscription={sellerSubscription}
                    transactions={sellerTransactions}
                    onOpenPromoteModal={handleOpenPromoteModal}
                    onOpenPlansModal={() => setIsPlansModalOpen(true)}
                    onOpenPostAd={() => {
                      handleOpenPostAd();
                    }}
                    onTogglePauseProduct={handleTogglePauseProduct}
                    onMarkProductAsSold={handleMarkProductAsSold}
                    onDeleteProduct={handleDeleteProduct}
                  />
                </div>

                {/* PAN-AFRICAN LANGUAGE TOGGLE SETTINGS CARD */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Globe className="w-4 h-4 text-[#FF6600]" />
                    <h4 className="text-xs font-bold text-slate-900">Pan-African Language Settings</h4>
                  </div>
                  <p className="text-[11px] text-slate-500">Choose your preferred locale to serve the diaspora community:</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { code: 'en', label: 'English', flag: '🇬🇧' },
                      { code: 'fr', label: 'Français', flag: '🇫🇷' },
                      { code: 'sw', label: 'Kiswahili', flag: '🇰🇪' },
                      { code: 'ar', label: 'العربية', flag: '🇸🇦' },
                    ].map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => setCurrentLanguage(lang.code as LanguageCode)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          currentLanguage === lang.code
                            ? 'bg-orange-50 text-[#FF6600] border-[#FF6600] ring-1 ring-[#FF6600]'
                            : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span>{lang.flag}</span>
                          <span>{lang.label}</span>
                        </span>
                        {currentLanguage === lang.code && <CheckCircle2 className="w-3.5 h-3.5 text-[#FF6600]" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* SELLER RETENTION ALERT SETTING CARD */}
                <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Bell className="w-4 h-4 text-[#FF6600]" />
                    <h4 className="text-xs font-bold text-slate-900">Seller Retention Alerts</h4>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Alert on new ads from interacted sellers</p>
                      <p className="text-[10px] text-slate-500">Get in-app bell notifications when favorite or previously contacted sellers post new products.</p>
                    </div>
                    <button
                      onClick={() => setNotifyInteractedSellers(!notifyInteractedSellers)}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                        notifyInteractedSellers ? 'bg-[#FF6600]' : 'bg-slate-300'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                        notifyInteractedSellers ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                <div className="p-4 bg-white rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Google account connected</h4>
                    <p className="text-[11px] text-slate-500">Your Dias account is linked to your Google sign-in. Identity checks are handled privately by authorised admins.</p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700"><CheckCircle2 className="w-3.5 h-3.5"/> Connected</span>
                </div>

                {isEditingProfile ? (
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
                    <h4 className="font-bold text-slate-900 pb-2 border-b border-slate-100">
                      {t.upgradeProfile}
                    </h4>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">{t.profileImage}</label>
                      <label className="flex items-center gap-2 rounded-xl border border-dashed border-orange-300 bg-orange-50 p-3 text-xs font-semibold text-[#D94F00] cursor-pointer">
                        <UploadCloud className="w-4 h-4" />
                        <span>Choose a new profile photo</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.currentTarget.value = '';
                          if (!file) return;
                          try {
                            const uploaded = await uploadDiasFile(file, 'profile');
                            if (uploaded.url) setProfileData(previous => ({ ...previous, profileImage: uploaded.url! }));
                          } catch (error) {
                            alert(error instanceof Error ? error.message : 'Profile photo upload failed.');
                          }
                        }} />
                      </label>
                      {profileData.profileImage && <img src={profileData.profileImage} alt="Profile preview" className="mt-2 h-14 w-14 rounded-full object-cover border border-slate-200" />}
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Full Name / Store Name</label>
                      <input
                        type="text"
                        value={profileData.name}
                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Skills / Profession (Optional)</label>
                      <input
                        type="text"
                        value={profileData.profession}
                        onChange={(e) => setProfileData({ ...profileData, profession: e.target.value })}
                        placeholder="e.g. Fashion designer, mechanic, software developer"
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                      <p className="mt-1 text-[10px] text-slate-500">Leave blank if you do not want to showcase professional skills.</p>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">About you / Skills portfolio</label>
                      <textarea
                        value={profileData.bio}
                        onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                        rows={3}
                        maxLength={500}
                        placeholder="Describe your products, services, experience or what you want other members to know."
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 resize-y"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">{t.verifiedPhone}</label>
                      <input
                        type="tel"
                        value={profileData.phone}
                        onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                        placeholder="+234..."
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                      <p className="mt-1 text-[10px] text-slate-500">Phone number is saved but is not marked verified until a verification process is completed.</p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="font-semibold text-slate-700">{t.validIdSubmission}</p>
                      <p className="mt-1 text-[11px] text-slate-600">Seller access status: <strong>{accountProfile?.sellerVerificationStatus?.replace('_', ' ') || 'Not submitted'}</strong></p>
                      <p className="mt-1 text-[10px] text-slate-500">Identity documents are uploaded privately and reviewed by Dias administrators. They cannot be edited here.</p>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">{t.addressHiddenNotice}</label>
                      <input
                        type="text"
                        value={profileData.address}
                        onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">{t.mapTrackerAuth}</label>
                      <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-slate-600 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span className="text-[11px]">No GPS location has been shared.</span>
                      </div>
                    </div>

                    <button
                      onClick={async () => {
                        if (!accountProfile?.uid) { setIsAuthOpen(true); return; }
                        try {
                          const updated = await updateDiasAccountProfile({
                            displayName: profileData.name,
                            phone: profileData.phone,
                            address: profileData.address,
                            photoURL: profileData.profileImage,
                            profession: profileData.profession,
                            bio: profileData.bio,
                          });
                          setAccountProfile(updated);
                          setIsEditingProfile(false);
                          setProfileSuccessMessage('Your profile has been saved securely.');
                          setTimeout(() => setProfileSuccessMessage(null), 4000);
                        } catch (error) {
                          alert(error instanceof Error ? error.message : 'Your profile could not be saved.');
                        }
                      }}
                      className="w-full py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl shadow-md cursor-pointer"
                    >
                      {t.saveProfile}
                    </button>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Seller verification</span>
                      <span className="font-bold text-slate-900 capitalize">{accountProfile?.sellerVerificationStatus?.replace('_', ' ') || 'Not submitted'}</span>
                    </div>
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="text-slate-500 font-medium">Secured Address</span>
                      <span className="font-bold text-slate-800 text-right max-w-[200px] truncate">{profileData.address}</span>
                    </div>
                    <div className="p-3.5 flex justify-between items-center">
                      <span className="text-slate-500 font-medium">GPS Location Tracker</span>
                      <span className="font-bold text-slate-500">Not shared</span>
                    </div>
                    <button 
                      onClick={() => setIsEditingProfile(true)}
                      className="w-full p-3.5 flex justify-between items-center text-left hover:bg-slate-50 font-bold text-[#FF6600] cursor-pointer"
                    >
                      <span>Update Profile & Address</span>
                      <span>→</span>
                    </button>
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-100 text-xs">
                  <button 
                    onClick={() => setIsLocationModalOpen(true)}
                    className="w-full p-3.5 flex justify-between items-center text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <span>{t.changeRegion}</span>
                    <span className="text-slate-400 font-semibold">{activeCity}</span>
                  </button>
                  <button 
                    onClick={() => {
                      handleOpenPostAd();
                    }}
                    className="w-full p-3.5 flex justify-between items-center text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <span>{t.postNewAd}</span>
                    <span className="text-[#FF6600] font-bold">+ SELL</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="w-full p-3.5 flex justify-between items-center text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <span>My order requests</span>
                    <span className="text-slate-400">{orders.length}</span>
                  </button>
                  <button 
                    onClick={() => setActiveTab('saved')}
                    className="w-full p-3.5 flex justify-between items-center text-left hover:bg-slate-50 cursor-pointer"
                  >
                    <span>{t.savedAds}</span>
                    <span className="text-slate-400">{savedProducts.length}</span>
                  </button>
                  <button 
                    onClick={() => alert('Marketplace safety: Direct Deals are paid to the seller directly and arranged between buyer and seller. Dias Deals are paid through Dias and include a 24-hour online inspection/dispute window after delivery is marked. Dias checkout is not escrow yet, and seller payouts are not automated. Verify the seller and item before paying.')}
                    className="w-full p-3.5 flex justify-between items-center text-left hover:bg-slate-50 text-orange-700 font-bold cursor-pointer"
                  >
                    <span>{t.trustInspectionPolicy}</span>
                    <span>🛡️</span>
                  </button>
                </div>
              </div>
              )
            )}
          </div>
        )}

        {!selectedProduct && !viewedUser && (
          <BottomNav
            activeTab={activeTab}
            onTabChange={(tab) => {
              if (tab === 'sell') {
                handleOpenPostAd();
              } else {
                setActiveTab(tab);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            savedCount={savedProductIds.length}
            unreadMessagesCount={2}
          />
        )}

        <LocationModal
          isOpen={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
          countries={SUPPORTED_COUNTRIES}
          activeCountry={activeCountry}
          activeCity={activeCity}
          onSelectLocation={(country, city) => {
            setActiveCountry(country);
            setActiveCity(city);
          }}
        />

        <PostAdModal
          isOpen={isPostAdOpen}
          onClose={() => setIsPostAdOpen(false)}
          categories={CATEGORIES}
          countries={SUPPORTED_COUNTRIES}
          activeCountry={activeCountry}
          activeCity={activeCity}
          onAddProduct={handleAddProduct}
          sellerSubscription={sellerSubscription}
          currentActiveCount={products.filter(p => p.seller.id === accountProfile?.uid && (p.status === 'approved' || !p.status)).length}
          onOpenPlansModal={() => setIsPlansModalOpen(true)}
          sellerName={accountProfile?.displayName || ''}
          sellerVerified={accountProfile?.sellerVerificationStatus === 'approved'}
        />

        {resetPasswordToken && (
          <ResetPasswordModal
            token={resetPasswordToken}
            onClose={() => {
              setResetPasswordToken(null);
              window.history.replaceState({}, '', '/');
            }}
            onComplete={() => {
              window.history.replaceState({}, '', '/');
            }}
          />
        )}

        <AuthModal
          isOpen={isAuthOpen}
          onClose={() => {
            setIsAuthOpen(false);
            if (window.location.pathname === '/sign-in' || window.location.pathname === '/sign-up') window.history.pushState({}, '', '/');
          }}
          onLoginSuccess={(name) => setProfileSuccessMessage(`Welcome to Dias, ${name}.`)}
          onStartCompleteRegistration={(email) => {
            setCompleteRegEmail(email);
            window.history.pushState({}, '', '/complete-registration');
            setIsCompleteRegOpen(true);
          }}
        />

        <CompleteRegistrationModal
          isOpen={isCompleteRegOpen}
          onClose={() => {
            setIsCompleteRegOpen(false);
            if (window.location.pathname === '/complete-registration') window.history.pushState({}, '', '/');
          }}
          userEmail={completeRegEmail}
          onCompleteSubmission={async (data) => {
            if (!accountProfile?.uid) {
              alert('Please sign in before submitting seller verification.');
              setIsAuthOpen(true);
              return;
            }
            try {
              await submitSellerVerification(accountProfile.uid, data);
              setProfileData(prev => ({
                ...prev,
                name: data.fullName,
                phone: data.phone,
                address: data.address,
                profileImage: data.profileImage,
                idType: data.idType,
                idNumber: data.idNumber,
                profession: data.profession,
                bio: data.bio,
              }));
              setAccountProfile(previous => previous ? {
                ...previous,
                displayName: data.fullName,
                phone: data.phone,
                address: data.address,
                photoURL: data.profileImage || previous.photoURL,
                profession: data.profession,
                bio: data.bio,
                profileCompleted: true,
                sellerVerificationStatus: 'pending_review',
              } : previous);
              setAccountStatus('pending_review');
              setIsCompleteRegOpen(false);
              window.history.replaceState({}, '', '/');
              setActiveTab('profile');
              alert('Your profile is complete. Your identity and seller details have been submitted for admin review. Buying is now available; selling unlocks after admin approval.');
            } catch (error) {
              alert(error instanceof Error ? error.message : 'Your verification details could not be submitted.');
            }
          }}
        />

        <AdminPanelModal
          isOpen={isAdminModalOpen}
          onClose={() => setIsAdminModalOpen(false)}
          products={products}
          onApproveProduct={handleApproveProduct}
          onRejectProduct={handleRejectProduct}
          isAdmin={isAdmin}
          sellerPlans={sellerPlans}
          onUpdateSellerPlans={handleUpdateSellerPlans}
          promotionPackages={promotionPackages}
          onUpdatePromotionPackages={handleUpdatePromotionPackages}
          diasDealFees={diasDealFees}
          onUpdateDiasDealFees={handleUpdateDiasDealFees}
          diasDealRevenue={diasDealRevenue}
          adCampaigns={adCampaigns}
          onUpdateAdCampaigns={handleUpdateAdCampaigns}
          transactions={transactions}
          paymentRequests={paymentRequests}
          sellerVerifications={sellerVerifications}
          onReviewSellerVerification={handleReviewSellerVerification}
          onReviewPaymentRequest={handleReviewPaymentRequest}
          orderDisputes={adminOrderDisputes}
          onReviewOrderDispute={handleReviewOrderDispute}
          sellerPayouts={adminSellerPayouts}
          onReviewSellerPayout={handleReviewSellerPayout}
        />

        <PromoteListingModal
          isOpen={isPromoteModalOpen}
          onClose={() => setIsPromoteModalOpen(false)}
          product={selectedProductToPromote}
          packages={promotionPackages}
          subscription={sellerSubscription}
          userId={accountProfile?.uid || null}
          onActivatePromotion={handleActivatePromotion}
        />

        <SellerPlansModal
          isOpen={isPlansModalOpen}
          onClose={() => setIsPlansModalOpen(false)}
          plans={sellerPlans}
          currentSubscription={sellerSubscription}
          userId={accountProfile?.uid || null}
          onSelectPlan={handleUpgradeSubscription}
        />

        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cartItems={cartItems}
          onRemoveItem={handleRemoveCartItem}
          onClearCart={handleClearCart}
          onCreateOrder={handleCreateOrder}
          diasDealFees={diasDealFees}
          selectedCurrency="NGN"
          currencyRate={1}
          currencySymbol="₦"
        />

        <NotificationsModal
          isOpen={isNotificationsOpen}
          onClose={() => setIsNotificationsOpen(false)}
          notifications={notifications}
          onMarkAllAsRead={async () => {
            try {
              await markAllDiasNotificationsRead();
              setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            } catch (error) {
              alert(error instanceof Error ? error.message : 'Notifications could not be marked as read.');
            }
          }}
        />

        <Footer
          onOpenPostAd={() => {
            handleOpenPostAd();
          }}
          onOpenAndroidModal={() => setIsAndroidModalOpen(true)}
          onOpenLocationModal={() => setIsLocationModalOpen(true)}
          onOpenLegal={(type) => setLegalModalType(type)}
        />

        <LegalModal
          isOpen={legalModalType !== null}
          type={legalModalType}
          onClose={() => setLegalModalType(null)}
        />

        {!isNativeApk && (
          <AndroidAppModal
            isOpen={isAndroidModalOpen}
            onClose={() => setIsAndroidModalOpen(false)}
            onToggleAndroidView={() => {}}
          />
        )}
      </div>
    </div>
  );
}

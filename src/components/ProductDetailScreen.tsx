import React, { useState, useEffect } from 'react';
import { 
  ChevronLeft, 
  Share2, 
  Bookmark, 
  Globe, 
  MoreVertical, 
  MapPin, 
  MessageCircle, 
  Phone, 
  Camera, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle,
  ChevronRight,
  Copy,
  Check,
  Flag,
  Lock,
  Unlock,
  Building2,
  Star,
  UserCheck,
  Bell,
  BellRing,
  Clock,
  Maximize2,
  X
} from 'lucide-react';
import { Product, SellerProfile } from '../types';
import { ProductCard } from './ProductCard';
import { Translations, LanguageCode } from '../utils/i18n';

interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  verifiedHub: boolean;
}

interface ProductDetailScreenProps {
  product: Product;
  onBack: () => void;
  isBookmarked: boolean;
  onToggleBookmark: (productId: string) => void;
  allProducts: Product[];
  onSelectProduct: (product: Product) => void;
  onViewSeller?: (seller: SellerProfile) => void;
  onStartConversation: (product: Product, firstMessage: string) => Promise<void>;
  t: Translations;
  currentLanguage: LanguageCode;
}

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  product,
  onBack,
  isBookmarked,
  onToggleBookmark,
  allProducts,
  onSelectProduct,
  onViewSeller,
  onStartConversation,
  t,
  currentLanguage,
}) => {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [showPhone, setShowPhone] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Tap-to-Zoom Lightbox State
  const [isZoomModalOpen, setIsZoomModalOpen] = useState(false);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [zoomPosition, setZoomPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Escrow / Trust Tracker & Inspection Window Countdown State
  const [escrowStatus, setEscrowStatus] = useState<'none' | 'held_in_escrow' | 'released_to_seller'>('none');
  const [countdownSeconds, setCountdownSeconds] = useState<number>(48 * 3600); // 48 hours local Hub inspection window

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (escrowStatus === 'held_in_escrow' && countdownSeconds > 0) {
      timer = setInterval(() => {
        setCountdownSeconds(prev => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [escrowStatus, countdownSeconds]);

  const formatCountdown = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}h ${minutes.toString().padStart(2, '0')}m ${seconds.toString().padStart(2, '0')}s`;
  };

  // Price Alert State
  const [isPriceAlertActive, setIsPriceAlertActive] = useState(false);
  const [alertToast, setAlertToast] = useState<string | null>(null);

  // Seller Reviews State
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: 'rev-1',
      author: 'Chinedu E.',
      rating: 5,
      date: '2 days ago',
      comment: 'Inspected at Ikeja Hub. Condition was exactly as described. Very trustworthy seller!',
      verifiedHub: true,
    },
    {
      id: 'rev-2',
      author: 'Amina K.',
      rating: 5,
      date: '1 week ago',
      comment: 'Smooth escrow transaction. Funds were released after successful delivery.',
      verifiedHub: true,
    },
  ]);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [newAuthor, setNewAuthor] = useState('');

  // Report Seller State
  const [showReportModal, setShowReportModal] = useState(false);
  const [selectedReasonIndex, setSelectedReasonIndex] = useState(0);
  const [reportDetails, setReportDetails] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);

  useEffect(() => {
    setActivePhotoIndex(0);
  }, [product.id]);

  const images = product.images.length > 0 ? product.images : [
    'https://images.unsplash.com/photo-1520031441872-265e4ff70366?w=900'
  ];

  const safeActiveIndex = activePhotoIndex < images.length ? activePhotoIndex : 0;
  const sidePhotos = images
    .map((url, idx) => ({ url, idx }))
    .filter((item) => item.idx !== safeActiveIndex);

  const similarProducts = allProducts
    .filter(p => p.id !== product.id && (p.categoryId === product.categoryId || p.seller.storeName === product.seller.storeName))
    .slice(0, 4);

  const handleStartChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || chatSending) return;
    setChatSending(true);
    setChatError(null);
    try {
      await onStartConversation(product, chatMessage.trim());
      setChatMessage('');
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'The message could not be sent.');
    } finally {
      setChatSending(false);
    }
  };

  const handleQuickQuestion = (q: string) => {
    setChatMessage(q);
  };

  const handleNativeShare = async () => {
    const shareTitle = product.title;
    const shareText = `Check out ${product.title} on Diaspora Mall for ${product.priceFormatted || product.price}`;
    const shareUrl = window.location.href;
    const nativeBridge = (window as unknown as { DiasporaNative?: { postMessage: (msg: string) => void } }).DiasporaNative;

    if (nativeBridge) {
      nativeBridge.postMessage(JSON.stringify({
        type: 'share',
        title: shareTitle,
        text: shareText,
        url: shareUrl,
      }));
      setShowShareModal(false);
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        setShowShareModal(false);
      } catch (err) {
        // user cancelled
      }
    } else {
      handleCopyLink();
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => {
      setCopiedLink(false);
      setShowShareModal(false);
    }, 1800);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitted(true);
    setTimeout(() => {
      setReportSubmitted(false);
      setShowReportModal(false);
      setReportDetails('');
    }, 2500);
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    const review: Review = {
      id: 'rev-' + Date.now(),
      author: newAuthor.trim() || 'Verified Buyer',
      rating: newRating,
      date: 'Just now',
      comment: newComment.trim(),
      verifiedHub: true,
    };

    setReviews(prev => [review, ...prev]);
    setShowReviewModal(false);
    setNewComment('');
    setNewAuthor('');
  };

  const togglePriceAlert = () => {
    const nextState = !isPriceAlertActive;
    setIsPriceAlertActive(nextState);
    if (nextState) {
      setAlertToast(`🔔 Price Alert Enabled for ID [${product.id}]! Push notification will fire if price drops below ${product.priceFormatted || product.price}.`);
    } else {
      setAlertToast('🔕 Price Alert disabled.');
    }
    setTimeout(() => setAlertToast(null), 3500);
  };

  // Dynamically generate pre-filled WhatsApp message with product title, price, and deep link
  const getWhatsAppUrl = () => {
    let cleanPhone = (product.seller.phoneContact || '').replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0') && cleanPhone.length === 11) {
      cleanPhone = '234' + cleanPhone.slice(1);
    } else if (cleanPhone.length === 10 && (cleanPhone.startsWith('8') || cleanPhone.startsWith('7') || cleanPhone.startsWith('9'))) {
      cleanPhone = '234' + cleanPhone;
    }
    if (!cleanPhone) {
      cleanPhone = '2348034567890';
    }

    const productUrl = `${window.location.origin}/?product=${encodeURIComponent(product.id)}`;
    const formattedPrice = product.priceFormatted || `₦${product.price.toLocaleString()}`;
    const message = `Hello ${product.seller.storeName || 'Seller'}, I am interested in purchasing "${product.title}" (${formattedPrice}) listed on Diaspora Mall.\n\nProduct Link: ${productUrl}\n\nIs this still available for Hub inspection?`;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  const whatsAppUrl = getWhatsAppUrl();

  return (
    <div className="bg-[#FAF8F5] min-h-screen pb-24">
      {/* Toast Alert */}
      {alertToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-2xl flex items-center gap-2 border border-orange-500 animate-in fade-in slide-in-from-top-3">
          <BellRing className="w-4 h-4 text-[#FF6600]" />
          <span>{alertToast}</span>
        </div>
      )}

      {/* Top App Bar */}
      <div className="bg-white px-3 py-2.5 flex items-center justify-between border-b border-slate-200 sticky top-0 z-40 shadow-2xs">
        <button
          onClick={onBack}
          className="flex items-center gap-1 text-[#FF6600] font-bold text-sm cursor-pointer hover:opacity-80 active:scale-95"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
          <span>{t.trendingAds}</span>
        </button>

        <div className="flex items-center gap-3 text-slate-700">
          <button 
            onClick={() => setShowShareModal(true)}
            className="hover:text-slate-900 cursor-pointer p-1 rounded-md hover:bg-slate-100 transition-colors"
            title={t.shareAd}
          >
            <Share2 className="w-4 h-4 text-[#FF6600]" />
          </button>

          <button 
            onClick={() => onToggleBookmark(product.id)}
            className="flex items-center gap-1 hover:text-slate-900 cursor-pointer"
            title={t.savedAds}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-orange-600 text-orange-600' : ''}`} />
            <span className="text-xs font-semibold">{isBookmarked ? '1' : '0'}</span>
          </button>

          <div className="flex items-center gap-0.5 text-xs font-semibold text-slate-800 uppercase">
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{currentLanguage}</span>
          </div>

          <button 
            onClick={() => setShowReportModal(true)}
            className="text-red-500 hover:text-red-700 cursor-pointer p-1"
            title={t.reportSeller}
          >
            <Flag className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto">
        {/* ESCROW / TRUST STATUS BANNER */}
        <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#FF6600]/20 text-[#FF6600] flex items-center justify-center shrink-0 border border-[#FF6600]/30">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div>
              <p className="font-bold">Diaspora Hub Escrow Protection</p>
              <p className="text-[10px] text-slate-400">Funds remain locked until physical Hub inspection confirmed.</p>
            </div>
          </div>
          <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
            100% Secured
          </span>
        </div>

        {/* Immersive Masonry Grid Layout for Product Photos */}
        <div className="relative w-full bg-slate-950 select-none">
          {images.length === 1 ? (
            <div 
              className="relative w-full aspect-4/3 bg-black overflow-hidden cursor-zoom-in group"
              onClick={() => {
                setActivePhotoIndex(0);
                setZoomScale(1);
                setZoomPosition({ x: 0, y: 0 });
                setIsZoomModalOpen(true);
              }}
            >
              <img
                src={images[0]}
                alt={product.title}
                className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
              />
              <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity shadow-sm z-10">
                <Maximize2 className="w-3.5 h-3.5 text-[#FF6600]" />
                <span>Tap to Zoom</span>
              </div>
            </div>
          ) : images.length === 2 ? (
            <div className="grid grid-cols-2 gap-1 h-[320px]">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="relative h-full bg-black overflow-hidden cursor-zoom-in group"
                  onClick={() => {
                    setActivePhotoIndex(idx);
                    setZoomScale(1);
                    setZoomPosition({ x: 0, y: 0 });
                    setIsZoomModalOpen(true);
                  }}
                >
                  <img src={img} alt={`${product.title} ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300" />
                  <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 opacity-80 group-hover:opacity-100">
                    <Maximize2 className="w-3 h-3 text-[#FF6600]" />
                    <span>{idx + 1}/{images.length}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Masonry / Asymmetric Grid for 3+ images */
            <div className="grid grid-cols-3 gap-1 h-[340px]">
              {/* Main Large Featured Photo */}
              <div 
                className="col-span-2 relative h-full bg-black overflow-hidden cursor-zoom-in group"
                onClick={() => {
                  setActivePhotoIndex(safeActiveIndex);
                  setZoomScale(1);
                  setZoomPosition({ x: 0, y: 0 });
                  setIsZoomModalOpen(true);
                }}
              >
                <img src={images[safeActiveIndex]} alt={`${product.title} ${safeActiveIndex + 1}`} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300" />
                <div className="absolute top-3 left-3 bg-[#FF6600] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                  <Camera className="w-3 h-3" />
                  <span>{safeActiveIndex === 0 ? 'Featured View' : `Photo ${safeActiveIndex + 1} of ${images.length}`}</span>
                </div>
                <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5 text-[#FF6600]" />
                  <span>Tap to Zoom</span>
                </div>
              </div>

              {/* Side Stack of Smaller Photos */}
              <div className="col-span-1 grid grid-rows-2 gap-1 h-full">
                {sidePhotos[0] && (
                  <div 
                    className="relative h-full bg-black overflow-hidden cursor-zoom-in group"
                    onClick={() => {
                      setActivePhotoIndex(sidePhotos[0].idx);
                      setZoomScale(1);
                      setZoomPosition({ x: 0, y: 0 });
                      setIsZoomModalOpen(true);
                    }}
                  >
                    <img src={sidePhotos[0].url} alt={`${product.title} ${sidePhotos[0].idx + 1}`} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300" />
                    <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                      {sidePhotos[0].idx + 1}/{images.length}
                    </div>
                  </div>
                )}

                {sidePhotos[1] && (
                  <div 
                    className="relative h-full bg-black overflow-hidden cursor-zoom-in group"
                    onClick={() => {
                      setActivePhotoIndex(sidePhotos[1].idx);
                      setZoomScale(1);
                      setZoomPosition({ x: 0, y: 0 });
                      setIsZoomModalOpen(true);
                    }}
                  >
                    <img src={sidePhotos[1].url} alt={`${product.title} ${sidePhotos[1].idx + 1}`} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300" />
                    {images.length > 3 ? (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white text-center p-1 cursor-pointer group-hover:bg-black/50 transition-colors">
                        <Camera className="w-5 h-5 text-[#FF6600] mb-0.5" />
                        <span className="text-xs font-black">+{images.length - 3} Photos</span>
                        <span className="text-[9px] text-slate-300">View All</span>
                      </div>
                    ) : (
                      <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-xs text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                        {sidePhotos[1].idx + 1}/{images.length}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Bottom badge showing total photos */}
          <div className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-xs text-white text-xs font-bold px-2.5 py-1 rounded-md flex items-center gap-1.5 z-10 pointer-events-none">
            <Camera className="w-3.5 h-3.5 text-[#FF6600]" />
            <span>{images.length} Photos · Tap any to open Masonry Lightbox</span>
          </div>
        </div>

        {/* Thumbnail Strip beneath the main image when product has more than 3 photos */}
        {images.length > 3 && (
          <div className="bg-slate-900 border-t border-slate-800 px-3 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {images.map((imgUrl, idx) => {
              const isActive = safeActiveIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  aria-label={`Select photo ${idx + 1} of ${images.length}`}
                  className={`relative w-14 h-14 rounded-lg overflow-hidden shrink-0 transition-all cursor-pointer ${
                    isActive
                      ? 'border-2 border-[#FF6600] ring-2 ring-[#FF6600]/30 scale-105 opacity-100 shadow-md'
                      : 'border border-white/20 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.title} thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute bottom-0.5 right-0.5 text-[9px] font-bold px-1 rounded ${
                      isActive ? 'bg-[#FF6600] text-white' : 'bg-black/70 text-slate-200'
                    }`}
                  >
                    {idx + 1}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setActivePhotoIndex(safeActiveIndex);
                setZoomScale(1);
                setZoomPosition({ x: 0, y: 0 });
                setIsZoomModalOpen(true);
              }}
              className="shrink-0 h-14 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5 text-[#FF6600]" />
              <span className="text-[10px] font-bold whitespace-nowrap">Zoom All</span>
            </button>
          </div>
        )}

        {/* Primary Details Card */}
        <div className="bg-white p-4 border-b border-slate-200">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 flex-wrap gap-2">
            <div className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{product.location.city}, {product.postedTime || '2 hours ago'}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {product.isInspected && (
                <span className="bg-orange-50 text-[#FF6600] text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-200 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-[#FF6600]" />
                  <span>{t.hubInspected}</span>
                </span>
              )}
              {product.isPromoted && (
                <span className="text-[10px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-sm border border-slate-200">
                  Promoted
                </span>
              )}
            </div>
          </div>

          <h1 className="text-lg font-bold text-slate-900 leading-snug mb-2">
            {product.title}
          </h1>

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-black text-[#FF6600] tabular-nums tracking-tight">
                {product.priceFormatted || `₦ ${product.price.toLocaleString()}`}
              </span>
              {product.isNegotiable && (
                <span className="text-xs text-slate-500 font-medium">{t.negotiable}</span>
              )}
            </div>

            {/* SET PRICE ALERT BUTTON */}
            <button
              onClick={togglePriceAlert}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs ${
                isPriceAlertActive
                  ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
              }`}
              title="Set Price Alert for push notification if price drops"
            >
              <Bell className={`w-3.5 h-3.5 ${isPriceAlertActive ? 'fill-slate-950' : ''}`} />
              <span>{isPriceAlertActive ? 'Price Alert Active' : 'Set Price Alert'}</span>
            </button>
          </div>

          {/* ESCROW STATUS & BUY BUTTON */}
          <div className="mb-4 p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">Escrow Status:</span>
              {escrowStatus === 'none' && (
                <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Ready for Secure Escrow Checkout
                </span>
              )}
              {escrowStatus === 'held_in_escrow' && (
                <span className="text-xs font-bold text-orange-800 bg-orange-100 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                  <Lock className="w-3 h-3" /> Payment Held in Escrow 🛡️
                </span>
              )}
              {escrowStatus === 'released_to_seller' && (
                <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Unlock className="w-3 h-3 text-emerald-600" /> Released to Seller ✓
                </span>
              )}
            </div>

            {escrowStatus === 'none' && (
              <button
                onClick={() => setEscrowStatus('held_in_escrow')}
                className="w-full py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
              >
                <Lock className="w-4 h-4" />
                <span>Buy with Escrow Protection ({product.priceFormatted || product.price})</span>
              </button>
            )}

            {escrowStatus === 'held_in_escrow' && (
              <div className="space-y-2.5 bg-orange-50/80 p-3 rounded-xl border border-orange-200">
                <div className="flex items-center justify-between text-xs font-bold text-orange-900">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#FF6600] animate-pulse" />
                    <span>Hub Inspection Window:</span>
                  </div>
                  <span className="bg-orange-600 text-white px-2 py-0.5 rounded-md tabular-nums font-mono text-xs shadow-2xs">
                    {formatCountdown(countdownSeconds)}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-orange-200/80 h-2 rounded-full overflow-hidden">
                  <div 
                    className="bg-[#FF6600] h-full transition-all duration-1000 rounded-full"
                    style={{ width: `${(countdownSeconds / (48 * 3600)) * 100}%` }}
                  />
                </div>

                <p className="text-[11px] text-slate-600 leading-tight">
                  Your payment is securely held in Diaspora Mall Hub Escrow. Inspect the item at your local Hub before the window expires or release funds.
                </p>
                <button
                  onClick={() => setEscrowStatus('released_to_seller')}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-md"
                >
                  <Building2 className="w-4 h-4" />
                  <span>Confirm Hub Inspection & Release Funds</span>
                </button>
              </div>
            )}

            {escrowStatus === 'released_to_seller' && (
              <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-900 text-[11px] font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Inspection confirmed at Hub. Funds have been successfully released to seller account!</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-3">
            <a
              href={whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 active:scale-98 transition-all cursor-pointer shadow-xs"
            >
              <MessageCircle className="w-4 h-4 fill-white text-white" />
              <span>Chat on WhatsApp</span>
            </a>

            <button
              onClick={() => setShowPhone(!showPhone)}
              className="py-2.5 px-3 bg-[#FF6600] text-white rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#E05A00] active:scale-98 transition-all cursor-pointer shadow-xs"
            >
              <Phone className="w-4 h-4" />
              <span>{showPhone ? product.seller.phoneContact : t.showContact}</span>
            </button>
          </div>

          {product.marketPriceRange && (
            <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-700 font-medium text-center">
              <span>{t.marketPrice}: </span>
              <strong className="text-slate-900">{product.marketPriceRange}</strong>
            </div>
          )}
        </div>

        {/* Chat with the Seller Section */}
        <div className="bg-white p-4 mt-2 border-y border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            {t.chatWithSeller}
          </h3>

          <div className="flex gap-2 overflow-x-auto no-scrollbar mb-2.5">
            {['Is this still available?', 'What is your last price?', 'Can I inspect at the Hub?'].map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleQuickQuestion(q)}
                className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium rounded-full shrink-0 border border-slate-200/60 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleStartChat} className="space-y-2.5">
            <textarea
              rows={2}
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder={t.typeMessage}
              className="w-full p-2.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FF6600] text-slate-900"
              required
            />

            <button
              type="submit"
              disabled={chatSending}
              className="w-full py-2.5 bg-[#FDBA74] hover:bg-[#FB923C] active:scale-98 text-slate-900 font-bold text-xs rounded-lg transition-colors cursor-pointer"
            >
              {chatSending ? 'Sending…' : t.startChat}
            </button>

            {chatError && <p className="text-xs font-semibold text-red-600">{chatError}</p>}
          </form>
        </div>

        {/* Specifications */}
        {product.specs && (
          <div className="bg-white p-4 mt-2 border-y border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 mb-2.5">
              {t.specifications}
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {Object.entries(product.specs).map(([key, val]) => (
                <div key={key} className="py-2 flex justify-between">
                  <span className="text-slate-500">{key}</span>
                  <span className="font-semibold text-slate-900 text-right">{val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Description */}
        <div className="bg-white p-4 mt-2 border-y border-slate-200">
          <h3 className="text-sm font-bold text-slate-900 mb-2">
            {t.description}
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
            {product.description}
          </p>
        </div>

        {/* Seller Info & Reviews */}
        <div className="bg-white p-4 mt-2 border-y border-slate-200 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div
              className={`flex items-center gap-3 min-w-0 ${onViewSeller ? 'cursor-pointer' : ''}`}
              onClick={() => onViewSeller?.(product.seller)}
            >
              <img
                src={product.seller.logo}
                alt={product.seller.storeName}
                className="w-12 h-12 rounded-full object-cover border border-slate-200"
              />
              <div>
                <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
                  {product.seller.storeName}
                  <span className="bg-orange-100 text-[#FF6600] text-[9px] font-bold px-1.5 py-0.2 rounded-full flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3" />
                    <span>{t.verifiedId}</span>
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  {product.sellerTenure || '5+ YEARS ON JIJI'} · {product.seller.completedOrders} sales
                </p>
                <div className="flex items-center gap-1.5 mt-1 text-xs">
                  <div className="flex items-center text-amber-500">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="font-bold text-slate-900">{product.seller.rating}</span>
                  <span className="text-slate-400">({reviews.length} buyer reviews)</span>
                </div>
              </div>
            </div>
            {onViewSeller && (
              <button
                type="button"
                onClick={() => onViewSeller(product.seller)}
                className="shrink-0 px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-[#FF6600] rounded-lg text-xs font-bold border border-orange-200 transition-colors cursor-pointer"
              >
                View profile
              </button>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <h5 className="text-xs font-bold text-slate-900">Verified Buyer Reviews</h5>
            <button
              onClick={() => setShowReviewModal(true)}
              className="px-3 py-1.5 bg-orange-50 hover:bg-orange-100 text-[#FF6600] rounded-lg text-xs font-bold border border-orange-200 transition-colors cursor-pointer"
            >
              + Write a Review
            </button>
          </div>

          <div className="space-y-2.5">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <UserCheck className="w-3.5 h-3.5 text-[#FF6600]" />
                    <span>{rev.author}</span>
                    {rev.verifiedHub && (
                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded-xs">
                        Verified Hub Buyer
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-400">{rev.date}</span>
                </div>

                <div className="flex items-center gap-1 text-amber-500">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                <p className="text-slate-700 text-[11px] leading-snug">{rev.comment}</p>
              </div>
            ))}
          </div>

          <button
            onClick={() => setShowReportModal(true)}
            className="w-full py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border border-red-200 transition-colors cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>{t.reportSeller}</span>
          </button>
        </div>

        {/* Safety Tips */}
        <div className="bg-amber-50 p-4 m-3 rounded-xl border border-amber-200 text-xs text-amber-950 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{t.safetyTips}</span>
          </div>
          <ul className="list-disc pl-4 space-y-1 text-[11px] text-amber-900/90 leading-tight">
            <li>Do not pay in advance even for the delivery</li>
            <li>Try to meet at a safe, public location or verified Inspection Hub</li>
            <li>Check the item before you buy it</li>
            <li>Pay only after collecting the item</li>
          </ul>
        </div>

        {/* You may also like */}
        {similarProducts.length > 0 && (
          <div className="p-4 mt-2 bg-white border-t border-slate-200">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3 tracking-tight">
              {t.youMayAlsoLike}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {similarProducts.map((simProd) => (
                <ProductCard
                  key={simProd.id}
                  product={simProd}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Action Bar with Direct WhatsApp & Call CTAs */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 flex items-center justify-center shadow-lg">
        <div className="w-full max-w-[430px] flex items-center gap-2.5">
          <button
            onClick={() => setShowPhone(!showPhone)}
            className="flex-1 py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
          >
            <Phone className="w-4 h-4 text-slate-600" />
            <span className="truncate">{showPhone ? product.seller.phoneContact : 'Call Seller'}</span>
          </button>

          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-[1.6] py-2.5 px-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-98"
          >
            <MessageCircle className="w-4 h-4 fill-white text-white" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Write Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div 
            className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>Rate & Review Seller</span>
              </h3>
              <button
                onClick={() => setShowReviewModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-semibold cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>

            <form onSubmit={handleAddReview} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Your Name *</label>
                <input
                  type="text"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  placeholder="e.g. Adebayo O."
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Rating Stars *</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewRating(star)}
                      className="p-1 cursor-pointer"
                    >
                      <Star className={`w-6 h-6 ${star <= newRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                    </button>
                  ))}
                  <span className="font-bold text-slate-800 ml-2">{newRating} / 5 Stars</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Review Comment *</label>
                <textarea
                  rows={3}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Describe your buying experience and hub inspection..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-md"
              >
                Submit Verified Review
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Social Share Sheet Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
          <div 
            className="w-full max-w-sm bg-white rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in slide-in-from-bottom-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#FF6600]" />
                <span>{t.shareAd}</span>
              </h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-semibold cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>

            <p className="text-xs text-slate-600 line-clamp-1 font-medium">
              {product.title}
            </p>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                onClick={handleNativeShare}
                className="p-3 bg-orange-50 hover:bg-orange-100 text-[#FF6600] rounded-xl font-bold flex flex-col items-center gap-2 border border-orange-200 transition-colors cursor-pointer"
              >
                <Share2 className="w-5 h-5" />
                <span>{t.mobileShareSheet}</span>
              </button>

              <button
                onClick={handleCopyLink}
                className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold flex flex-col items-center gap-2 border border-slate-200 transition-colors cursor-pointer"
              >
                {copiedLink ? <Check className="w-5 h-5 text-orange-600" /> : <Copy className="w-5 h-5" />}
                <span>{copiedLink ? t.copiedLink : t.copyLink}</span>
              </button>
            </div>

            <div className="pt-2">
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Check out ${product.title} on Diaspora Mall: ${window.location.href}`)}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-3 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 fill-white" />
                <span>{t.shareWhatsApp}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Report Seller Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div 
            className="w-full max-w-sm bg-white rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-red-600 flex items-center gap-2">
                <Flag className="w-4 h-4" />
                <span>{t.reportSellerTitle}</span>
              </h3>
              <button
                onClick={() => setShowReportModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-semibold cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>

            {reportSubmitted ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-[#FF6600] mx-auto animate-bounce" />
                <p className="text-xs font-bold text-slate-900">{t.reportSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3 text-xs">
                <p className="text-slate-600 font-medium">
                  Select reason for reporting <strong>{product.seller.storeName}</strong>:
                </p>

                <div className="space-y-2">
                  {t.reportReasons.map((reason, idx) => (
                    <label key={idx} className="flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 cursor-pointer">
                      <input
                        type="radio"
                        name="reportReason"
                        checked={selectedReasonIndex === idx}
                        onChange={() => setSelectedReasonIndex(idx)}
                        className="mt-0.5 accent-[#FF6600]"
                      />
                      <span className="text-slate-800 font-medium leading-tight">{reason}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Additional details (Optional):</label>
                  <textarea
                    rows={2}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Provide context or link proofs..."
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shadow-md"
                >
                  {t.submitReport}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Full-Screen Tap-to-Zoom Lightbox Modal */}
      {isZoomModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col items-center justify-center select-none overflow-hidden animate-in fade-in"
          onClick={() => setIsZoomModalOpen(false)}
        >
          {/* Top Bar */}
          <div 
            className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between text-white z-50 bg-gradient-to-b from-black/80 to-transparent"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full">
                {activePhotoIndex + 1} of {images.length}
              </span>
              <span className="text-xs text-slate-300 hidden sm:inline">Pinch, wheel or buttons to zoom</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setZoomScale(prev => Math.max(1, prev - 0.5))}
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-lg cursor-pointer transition-colors"
                title="Zoom Out"
              >
                -
              </button>
              <span className="text-xs font-bold w-12 text-center">{Math.round(zoomScale * 100)}%</span>
              <button
                onClick={() => setZoomScale(prev => Math.min(4, prev + 0.5))}
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center font-bold text-lg cursor-pointer transition-colors"
                title="Zoom In"
              >
                +
              </button>
              <button
                onClick={() => { setZoomScale(1); setZoomPosition({ x: 0, y: 0 }); }}
                className="px-3 h-9 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold cursor-pointer transition-colors ml-1"
                title="Reset Zoom"
              >
                Reset
              </button>
              <button
                onClick={() => setIsZoomModalOpen(false)}
                className="w-9 h-9 rounded-full bg-red-600/80 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors ml-2"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Zoomable Image Container */}
          <div 
            className="relative w-full h-full flex items-center justify-center p-4 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 0.25 : -0.25;
              setZoomScale(prev => Math.max(1, Math.min(4, prev + delta)));
            }}
          >
            <img
              src={images[activePhotoIndex]}
              alt={product.title}
              style={{
                transform: `scale(${zoomScale}) translate(${zoomPosition.x}px, ${zoomPosition.y}px)`,
                transition: zoomScale === 1 ? 'transform 0.2s ease-out' : 'none',
              }}
              className="max-w-full max-h-[85vh] object-contain cursor-grab active:cursor-grabbing select-none"
              onClick={() => {
                if (zoomScale === 1) {
                  setZoomScale(2.5);
                } else {
                  setZoomScale(1);
                  setZoomPosition({ x: 0, y: 0 });
                }
              }}
            />
          </div>

          {/* Navigation Arrows in Lightbox */}
          {images.length > 1 && (
            <div 
              className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex items-center justify-between pointer-events-none z-40"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => {
                  setActivePhotoIndex((prev) => (prev > 0 ? prev - 1 : images.length - 1));
                  setZoomScale(1);
                  setZoomPosition({ x: 0, y: 0 });
                }}
                className="w-11 h-11 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center pointer-events-auto cursor-pointer border border-white/20 transition-all shadow-lg"
                title="Previous Image"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>

              <button
                onClick={() => {
                  setActivePhotoIndex((prev) => (prev < images.length - 1 ? prev + 1 : 0));
                  setZoomScale(1);
                  setZoomPosition({ x: 0, y: 0 });
                }}
                className="w-11 h-11 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center pointer-events-auto cursor-pointer border border-white/20 transition-all shadow-lg"
                title="Next Image"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
          )}

          {/* Thumbnail bar at bottom of lightbox */}
          <div 
            className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/70 backdrop-blur-md px-3 py-2 rounded-2xl border border-white/10 z-50 max-w-[90vw] overflow-x-auto no-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {images.map((imgUrl, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setActivePhotoIndex(idx);
                  setZoomScale(1);
                  setZoomPosition({ x: 0, y: 0 });
                }}
                className={`w-12 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                  activePhotoIndex === idx ? 'border-[#FF6600] scale-105 shadow-md' : 'border-white/30 opacity-60 hover:opacity-100'
                }`}
              >
                <img src={imgUrl} alt="Thumbnail" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

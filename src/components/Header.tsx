import React, { useState, useRef, useEffect } from 'react';
import {
  Search, ChevronDown, Mic, History, X, Bell, User, ShoppingBag,
  Menu, Home, Bookmark, MessageCircle, Package, Store, ShieldCheck,
  BriefcaseBusiness, Sparkles, CircleHelp, MapPin, ChevronRight, Globe2,
} from 'lucide-react';
import { CountryHub } from '../types';
import { LanguageCode } from '../utils/i18n';

type HeaderTab = 'home' | 'saved' | 'messages' | 'profile' | 'orders';

interface HeaderProps {
  activeCountry: CountryHub;
  activeCity: string;
  onOpenLocationModal: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onOpenPostAd: () => void;
  onSelectNiche: () => void;
  onHowToSell: () => void;
  onApplyJob: () => void;
  onHowToBuy: () => void;
  onNavigateTab: (tab: HeaderTab) => void;
  onSelectCategory: (categoryId: string) => void;
  currentLanguage: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  searchPlaceholder: string;
  unreadNotificationsCount: number;
  onOpenNotifications: () => void;
  onOpenAuth: () => void;
  cartItemCount: number;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeCountry,
  activeCity,
  onOpenLocationModal,
  searchQuery,
  onSearchChange,
  onOpenPostAd,
  onSelectNiche,
  onHowToSell,
  onApplyJob,
  onHowToBuy,
  onNavigateTab,
  onSelectCategory,
  currentLanguage,
  onLanguageChange,
  searchPlaceholder,
  unreadNotificationsCount,
  onOpenNotifications,
  onOpenAuth,
  cartItemCount,
  onOpenCart,
}) => {
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isMenuOpen]);

  const languages: { code: LanguageCode; label: string; flag: string }[] = [
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'sw', label: 'Kiswahili', flag: '🇰🇪' },
    { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  ];
  const currentLangObj = languages.find(l => l.code === currentLanguage) || languages[0];

  const addRecentSearch = (q: string) => {
    if (!q.trim()) return;
    setRecentSearches(prev => [q, ...prev.filter(item => item.toLowerCase() !== q.toLowerCase())].slice(0, 6));
  };

  const handleVoiceSearch = () => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      window.alert('Voice search is not supported by this browser.');
      return;
    }
    try {
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = currentLanguage === 'fr' ? 'fr-FR' : currentLanguage === 'ar' ? 'ar-SA' : currentLanguage === 'sw' ? 'sw-KE' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      setIsListening(true);
      recognition.onresult = (event: any) => {
        const speechResult = event.results[0][0].transcript;
        onSearchChange(speechResult);
        addRecentSearch(speechResult);
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const navigate = (action: () => void) => {
    setIsMenuOpen(false);
    action();
  };

  const menuLink = (icon: React.ReactNode, label: string, action: () => void, detail?: string) => (
    <button
      key={label}
      type="button"
      onClick={() => navigate(action)}
      className="w-full min-h-[52px] flex items-center gap-3 px-5 text-left text-[14px] font-semibold text-slate-700 hover:bg-orange-50 active:bg-orange-100 transition-colors"
    >
      <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">{icon}</span>
      <span className="flex-1">{label}</span>
      {detail && <span className="text-[10px] font-bold text-slate-400">{detail}</span>}
      <ChevronRight className="w-4 h-4 text-slate-300" />
    </button>
  );

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#07543f] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-5">
          <div className="h-[66px] flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open Dias menu"
              className="w-10 h-10 -ml-1 rounded-xl flex items-center justify-center hover:bg-white/10 active:bg-white/15"
            >
              <Menu className="w-7 h-7" strokeWidth={2.2} />
            </button>

            <button type="button" onClick={() => onNavigateTab('home')} className="flex items-center gap-2 min-w-0 text-left">
              <span className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0 shadow-sm">
                <img src="/icon.svg" alt="Dias" className="w-full h-full object-contain" />
              </span>
              <span className="leading-none">
                <span className="block text-[21px] sm:text-[23px] font-black tracking-[-1.2px]">dias<span className="text-[#ffbd79]">.</span></span>
                <span className="hidden sm:block text-[9px] text-emerald-100 font-semibold tracking-wide mt-1">SHOP AFRICAN. SELL GLOBALLY.</span>
              </span>
            </button>

            <div className="flex-1" />

            <button
              type="button"
              onClick={onOpenAuth}
              className="flex items-center gap-1.5 px-2 py-2 rounded-xl hover:bg-white/10 text-[12px] sm:text-sm font-bold whitespace-nowrap"
              aria-label="Sign in or open account"
            >
              <User className="w-5 h-5" />
              <span className="hidden xs:inline">Sign in</span>
            </button>

            <button
              type="button"
              onClick={onOpenNotifications}
              className="relative w-9 h-10 flex items-center justify-center rounded-xl hover:bg-white/10"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && <span className="absolute top-1 right-0 min-w-4 h-4 px-1 rounded-full bg-red-500 text-[9px] font-black flex items-center justify-center">{unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}</span>}
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative w-10 h-10 flex items-center justify-center rounded-xl hover:bg-white/10"
              aria-label="Shopping cart"
            >
              <ShoppingBag className="w-6 h-6" />
              <span className="absolute top-0.5 right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#ffb347] text-[#3d2814] text-[9px] font-black flex items-center justify-center">{cartItemCount}</span>
            </button>
          </div>

          <div className="pb-3" ref={searchContainerRef}>
            <div className="relative flex h-[48px] overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-black/5">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                onFocus={() => setIsFocused(true)}
                onKeyDown={(e) => { if (e.key === 'Enter') { addRecentSearch(searchQuery); setIsFocused(false); } }}
                placeholder={isListening ? 'Listening...' : searchPlaceholder}
                className="w-full min-w-0 bg-white text-slate-900 placeholder:text-slate-400 text-[14px] px-4 pr-2 outline-none"
              />
              <button type="button" onClick={handleVoiceSearch} aria-label="Voice search" className={`w-10 shrink-0 flex items-center justify-center text-slate-500 hover:text-[#07543f] ${isListening ? 'text-red-600 animate-pulse' : ''}`}>
                <Mic className="w-5 h-5" />
              </button>
              <button type="button" onClick={() => { addRecentSearch(searchQuery); setIsFocused(false); }} aria-label="Search Dias" className="w-[54px] shrink-0 bg-[#f36b21] hover:bg-[#df5d17] text-white flex items-center justify-center">
                <Search className="w-6 h-6" strokeWidth={2.5} />
              </button>
            </div>

            {isFocused && recentSearches.length > 0 && (
              <div className="absolute left-3 right-3 mt-1 bg-white text-slate-800 rounded-xl shadow-2xl border border-slate-200 p-2 z-50">
                <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 text-[11px] font-bold text-slate-500">
                  <span className="flex items-center gap-2"><History className="w-4 h-4 text-[#f36b21]" /> Recent searches</span>
                  <button type="button" onClick={() => setRecentSearches([])} className="text-orange-600">Clear</button>
                </div>
                {recentSearches.map((item, index) => (
                  <button key={index} type="button" onClick={() => { onSearchChange(item); setIsFocused(false); }} className="w-full text-left px-2 py-2 text-sm hover:bg-orange-50 rounded-lg">{item}</button>
                ))}
              </div>
            )}
          </div>
        </div>

        <nav className="bg-[#064735] border-t border-white/10">
          <div className="max-w-7xl mx-auto flex items-center gap-6 px-4 h-[43px] overflow-x-auto no-scrollbar text-[13px] sm:text-sm font-semibold whitespace-nowrap">
            <button type="button" onClick={onSelectNiche} className="hover:text-[#ffbd79]">Deals & offers</button>
            <button type="button" onClick={() => onNavigateTab('home')} className="hover:text-[#ffbd79]">Browse marketplace</button>
            <button type="button" onClick={onApplyJob} className="hover:text-[#ffbd79]">Jobs & services</button>
            <button type="button" onClick={onHowToSell} className="hover:text-[#ffbd79]">Sell on Dias</button>
            <button type="button" onClick={onHowToBuy} className="hover:text-[#ffbd79]">How to buy</button>
            <div className="relative ml-auto shrink-0">
              <button type="button" onClick={() => setShowLangMenu(!showLangMenu)} className="flex items-center gap-1.5 text-emerald-50 hover:text-white">
                <Globe2 className="w-4 h-4" /><span>{currentLangObj.flag} {currentLangObj.code.toUpperCase()}</span><ChevronDown className="w-3 h-3" />
              </button>
              {showLangMenu && (
                <div className="absolute right-0 top-8 w-40 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-100 py-1 z-50">
                  {languages.map(language => (
                    <button key={language.code} type="button" onClick={() => { onLanguageChange(language.code); setShowLangMenu(false); }} className={`w-full flex items-center justify-between px-3 py-2.5 text-xs hover:bg-orange-50 ${currentLanguage === language.code ? 'text-[#f36b21] font-bold' : ''}`}>
                      <span>{language.flag} {language.label}</span>{currentLanguage === language.code && <span>✓</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </nav>

        <button type="button" onClick={onOpenLocationModal} className="w-full bg-[#0d7255] hover:bg-[#0b654c] text-white text-left px-4 h-[42px] flex items-center gap-2 text-[12px] sm:text-sm font-semibold">
          <MapPin className="w-4 h-4" />
          <span>Deliver to <strong>{activeCity || activeCountry.name}</strong></span>
          <ChevronDown className="w-4 h-4 opacity-80" />
        </button>
      </header>

      {isMenuOpen && (
        <div className="fixed inset-0 z-[80]">
          <button type="button" aria-label="Close menu overlay" onClick={() => setIsMenuOpen(false)} className="absolute inset-0 bg-black/55" />
          <aside role="dialog" aria-modal="true" aria-label="Dias navigation menu" className="absolute left-0 top-0 bottom-0 w-[min(88vw,370px)] max-w-full bg-white text-slate-900 shadow-2xl flex flex-col animate-in slide-in-from-left duration-200">
            <div className="min-h-[112px] px-5 py-4 bg-[#07543f] text-white flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-9 h-9 bg-white rounded-xl p-1"><img src="/icon.svg" alt="" className="w-full h-full object-contain" /></span>
                  <span className="text-xl font-black tracking-tight">Welcome to Dias</span>
                </div>
                <p className="mt-3 text-[11px] text-emerald-100">Your African marketplace, wherever you are.</p>
                <button type="button" onClick={() => navigate(onOpenAuth)} className="mt-2 text-xs font-bold text-[#ffd09f]">Sign in or create an account <span aria-hidden="true">›</span></button>
              </div>
              <button type="button" onClick={() => setIsMenuOpen(false)} aria-label="Close menu" className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain py-2">
              <div className="px-5 pt-3 pb-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-slate-400">Your Dias</div>
              {menuLink(<Home className="w-4 h-4" />, 'Home', () => onNavigateTab('home'))}
              {menuLink(<Bookmark className="w-4 h-4" />, 'Saved items', () => onNavigateTab('saved'))}
              {menuLink(<Package className="w-4 h-4" />, 'My orders', () => onNavigateTab('orders'))}
              {menuLink(<MessageCircle className="w-4 h-4" />, 'Messages', () => onNavigateTab('messages'))}
              {menuLink(<User className="w-4 h-4" />, 'My profile', () => onNavigateTab('profile'))}

              <div className="mt-3 border-y border-slate-100 py-2">
                <div className="px-5 pt-2 pb-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-slate-400">Shop by category</div>
                {menuLink(<ShoppingBag className="w-4 h-4" />, 'All marketplace listings', () => onNavigateTab('home'))}
                {menuLink(<Sparkles className="w-4 h-4" />, 'Trending & featured deals', onSelectNiche)}
                {menuLink(<Store className="w-4 h-4" />, 'Vehicles', () => onSelectCategory('vehicles'))}
                {menuLink(<Home className="w-4 h-4" />, 'Property', () => onSelectCategory('property'))}
                {menuLink(<Package className="w-4 h-4" />, 'Phones & tablets', () => onSelectCategory('phones'))}
                {menuLink(<Globe2 className="w-4 h-4" />, 'Electronics', () => onSelectCategory('electronics'))}
                {menuLink(<Store className="w-4 h-4" />, 'Home & furniture', () => onSelectCategory('home'))}
                {menuLink(<Store className="w-4 h-4" />, 'Fashion', () => onSelectCategory('fashion'))}
                {menuLink(<Sparkles className="w-4 h-4" />, 'Beauty & personal care', () => onSelectCategory('beauty'))}
                {menuLink(<BriefcaseBusiness className="w-4 h-4" />, 'Services & skills', () => onSelectCategory('services'))}
                {menuLink(<Package className="w-4 h-4" />, 'Repair & construction', () => onSelectCategory('repair'))}
                {menuLink(<Package className="w-4 h-4" />, 'Commercial equipment', () => onSelectCategory('commercial'))}
                {menuLink(<Sparkles className="w-4 h-4" />, 'Leisure & activities', () => onSelectCategory('leisure'))}
                {menuLink(<User className="w-4 h-4" />, 'Babies & kids', () => onSelectCategory('babies'))}
                {menuLink(<Globe2 className="w-4 h-4" />, 'Food & agriculture', () => onSelectCategory('groceries'))}
                {menuLink(<User className="w-4 h-4" />, 'Animals & pets', () => onSelectCategory('animals'))}
              </div>

              <div className="py-2 border-b border-slate-100">
                <div className="px-5 pt-2 pb-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-slate-400">Sell & grow on Dias</div>
                {menuLink(<Store className="w-4 h-4" />, 'Sell an item', onOpenPostAd)}
                {menuLink(<Sparkles className="w-4 h-4" />, 'Promote your listings', onHowToSell)}
                {menuLink(<BriefcaseBusiness className="w-4 h-4" />, 'Seller plans & tools', () => onNavigateTab('profile'))}
              </div>

              <div className="py-2">
                <div className="px-5 pt-2 pb-2 text-[10px] font-extrabold uppercase tracking-[.14em] text-slate-400">Help & marketplace trust</div>
                {menuLink(<ShieldCheck className="w-4 h-4" />, 'Direct Deal & Dias Deal guide', onHowToBuy)}
                {menuLink(<CircleHelp className="w-4 h-4" />, 'How to buy safely', onHowToBuy)}
                {menuLink(<MapPin className="w-4 h-4" />, 'Change delivery location', onOpenLocationModal)}
              </div>

              <div className="mx-5 my-3 rounded-xl bg-orange-50 border border-orange-100 p-3">
                <p className="text-xs font-extrabold text-slate-800">Choose how you trade</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">Use Direct Deal to arrange payment with the seller, or choose Dias Deal for checkout through Dias. Check the terms shown before paying.</p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};

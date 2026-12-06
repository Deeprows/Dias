import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Mic, History, X, Bell, User, ShoppingBag } from 'lucide-react';
import { CountryHub } from '../types';
import { LanguageCode } from '../utils/i18n';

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
  onSelectNiche,
  onHowToSell,
  onApplyJob,
  onHowToBuy,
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

  const languages: { code: LanguageCode; label: string; flag: string }[] = [
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'fr', label: 'Français', flag: '🇫🇷' },
    { code: 'sw', label: 'Kiswahili', flag: '🇰🇪' },
    { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  ];

  const currentLangObj = languages.find(l => l.code === currentLanguage) || languages[0];

  const handleVoiceSearch = () => {
    const SpeechRecognitionAPI = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognitionAPI) {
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

        recognition.onerror = () => {
          setIsListening(false);
          simulateVoiceSearch();
        };

        recognition.onend = () => {
          setIsListening(false);
        };

        recognition.start();
      } catch (err) {
        setIsListening(false);
      }
    } else {
      window.alert('Voice search is not supported by this browser.');
    }
  };

  const addRecentSearch = (q: string) => {
    if (!q.trim()) return;
    setRecentSearches(prev => [q, ...prev.filter(item => item.toLowerCase() !== q.toLowerCase())].slice(0, 6));
  };

  return (
    <div className="bg-[#FF6600] text-white pt-2 pb-4 px-4 shadow-md sticky top-0 z-40 rounded-b-3xl">
      {/* Branded Logo & Tagline at Top Left + Language Selector Top Right */}
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-orange-400/30 max-w-lg mx-auto">
        <div className="flex items-center gap-2">
          {/* Branded Logo Icon */}
          <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shadow-xs shrink-0">
            <img src="/icon.svg" alt="Diaspora Mall Logo" className="w-full h-full object-contain" />
          </div>
          {/* Brand Name & Tagline */}
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-white">
                DIASPORA<span className="text-[#FDE047] ml-0.5">MALL</span>
              </span>
              <span className="bg-orange-900/80 text-[8.5px] font-bold text-orange-200 px-1.5 py-0.2 rounded-xs">
                OFFICIAL
              </span>
            </div>
            <span className="text-[10px] font-medium text-orange-100 tracking-tight">
              Shop African. Sell globally. Trade with trust.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Sign In / Register Button */}
          <button
            onClick={onOpenAuth}
            className="flex items-center gap-1 bg-white text-[#FF6600] hover:bg-orange-50 px-2.5 py-1.5 rounded-lg text-xs font-extrabold shadow-xs transition-all cursor-pointer shrink-0"
            title="Sign In or Register"
          >
            <User className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>

          <button
            onClick={onOpenCart}
            className="relative p-2 bg-orange-900/60 hover:bg-orange-900 text-white rounded-lg border border-orange-600/40 transition-colors cursor-pointer"
            title="Shopping basket"
          >
            <ShoppingBag className="w-4 h-4 text-orange-200" />
            {cartItemCount > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 rounded-full bg-emerald-600 px-1 text-[9px] font-extrabold text-white flex items-center justify-center">{cartItemCount}</span>}
          </button>

          {/* Notification Bell Icon */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 bg-orange-900/60 hover:bg-orange-900 text-white rounded-lg border border-orange-600/40 transition-colors cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4 text-orange-200" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-600 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center animate-pulse">
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* Language Selector Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-1 bg-orange-900/60 hover:bg-orange-900 text-white px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-orange-600/40 transition-colors cursor-pointer"
            >
              <span>{currentLangObj.flag}</span>
              <span className="uppercase text-[11px]">{currentLangObj.code}</span>
              <ChevronDown className="w-3 h-3 text-orange-200" />
            </button>

            {showLangMenu && (
              <div className="absolute right-0 mt-1 w-36 bg-white text-slate-800 rounded-xl shadow-xl border border-slate-100 py-1 z-50 animate-in fade-in zoom-in-95">
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      onLanguageChange(l.code);
                      setShowLangMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs font-medium flex items-center justify-between hover:bg-orange-50 transition-colors cursor-pointer ${
                      currentLanguage === l.code ? 'text-[#FF6600] font-bold bg-orange-50/75' : 'text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{l.flag}</span>
                      <span>{l.label}</span>
                    </span>
                    {currentLanguage === l.code && <span className="text-[#FF6600] text-xs font-bold">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top Search & Location Row */}
      <div className="flex items-center gap-2 max-w-lg mx-auto" ref={searchContainerRef}>
        <button
          onClick={onOpenLocationModal}
          className="flex items-center justify-between gap-1.5 bg-white text-slate-800 px-4 h-12 rounded-2xl text-sm font-semibold shadow-sm shrink-0 hover:bg-slate-50 transition-colors cursor-pointer min-w-[120px]"
        >
          <span className="truncate max-w-[90px]">{activeCity || activeCountry.name}</span>
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        </button>

        {/* Search Bar with Listening Animation & Recent Searches Dropdown */}
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            placeholder={isListening ? 'Listening for voice input...' : searchPlaceholder}
            className={`w-full h-12 bg-white text-slate-900 placeholder:text-slate-400 text-sm px-4 pr-20 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-600 transition-all ${
              isListening ? 'ring-4 ring-yellow-400 placeholder:text-orange-600 font-bold bg-orange-50' : ''
            }`}
          />
          
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceSearch}
              className={`p-1 rounded-md transition-all cursor-pointer ${
                isListening ? 'bg-red-500 text-white animate-pulse' : 'text-slate-600 hover:text-[#FF6600]'
              }`}
              title="Voice Search"
            >
              <Mic className={`w-5 h-5 ${isListening ? 'animate-bounce' : ''}`} />
            </button>
            <Search className="w-5 h-5 text-slate-400 pointer-events-none" />
          </div>

          {/* VISUAL LISTENING ANIMATION OVERLAY */}
          {isListening && (
            <div className="absolute -bottom-10 left-0 right-0 bg-slate-900 text-white text-[11px] font-semibold py-1.5 px-3 rounded-lg shadow-xl flex items-center justify-between z-50 border border-orange-500/50 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping"></span>
                <span>Listening... Speak now</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-1 h-3 bg-orange-500 animate-pulse rounded-full"></span>
                <span className="w-1 h-5 bg-orange-400 animate-pulse rounded-full" style={{ animationDelay: '150ms' }}></span>
                <span className="w-1 h-4 bg-orange-500 animate-pulse rounded-full" style={{ animationDelay: '300ms' }}></span>
                <span className="w-1 h-6 bg-yellow-400 animate-pulse rounded-full" style={{ animationDelay: '450ms' }}></span>
              </div>
            </div>
          )}

          {/* RECENT SEARCHES DROPDOWN */}
          {isFocused && !isListening && recentSearches.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white text-slate-800 rounded-xl shadow-2xl border border-slate-200 p-2 z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-slate-100 text-[11px] text-slate-500 font-bold px-1">
                <span className="flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#FF6600]" />
                  <span>Recent Searches</span>
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRecentSearches([]);
                  }}
                  className="text-slate-400 hover:text-red-600 text-[10px]"
                >
                  Clear
                </button>
              </div>

              <div className="space-y-1">
                {recentSearches.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      onSearchChange(item);
                      setIsFocused(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-orange-50 hover:text-[#FF6600] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>{item}</span>
                    <span className="text-[10px] text-slate-400">re-run</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 4 Quick Pills Row */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3 max-w-lg mx-auto">
        <button
          onClick={onSelectNiche}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#D95500] hover:bg-[#C24B00] text-white rounded-xl text-[15px] font-semibold whitespace-nowrap shadow-[0_2px_6px_rgba(120,40,0,0.25)] transition-colors cursor-pointer shrink-0 border border-orange-400/30"
        >
          <span className="text-base">🔍</span>
          <span>Niche Intelligence</span>
        </button>

        <button
          onClick={onHowToSell}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#D95500] hover:bg-[#C24B00] text-white rounded-xl text-[15px] font-semibold whitespace-nowrap shadow-[0_2px_6px_rgba(120,40,0,0.25)] transition-colors cursor-pointer shrink-0 border border-orange-400/30"
        >
          <span className="text-base">💸</span>
          <span>How to sell</span>
        </button>

        <button
          onClick={onApplyJob}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#D95500] hover:bg-[#C24B00] text-white rounded-xl text-[15px] font-semibold whitespace-nowrap shadow-[0_2px_6px_rgba(120,40,0,0.25)] transition-colors cursor-pointer shrink-0 border border-orange-400/30"
        >
          <span className="text-base">💻</span>
          <span>Apply for job</span>
        </button>

        <button
          onClick={onHowToBuy}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#D95500] hover:bg-[#C24B00] text-white rounded-xl text-[15px] font-semibold whitespace-nowrap shadow-[0_2px_6px_rgba(120,40,0,0.25)] transition-colors cursor-pointer shrink-0 border border-orange-400/30"
        >
          <span className="text-base">🧺</span>
          <span>How to buy</span>
        </button>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, Smartphone, Globe } from 'lucide-react';

interface FooterProps {
  onOpenPostAd: () => void;
  onOpenAndroidModal: () => void;
  onOpenLocationModal: () => void;
  onOpenLegal: (type: 'terms' | 'privacy') => void;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenPostAd,
  onOpenAndroidModal,
  onOpenLocationModal,
  onOpenLegal,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <footer className="px-3 pt-3 pb-24 md:pb-6">
      <div className="max-w-7xl mx-auto">
        <button
          type="button"
          onClick={() => setIsExpanded((value) => !value)}
          aria-expanded={isExpanded}
          aria-controls="diaspora-footer-links"
          className="w-full flex items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-[#08291F] px-4 py-3 text-left text-white shadow-sm transition-all hover:bg-[#0A3D2E] active:scale-[0.99]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-900 text-sm font-extrabold text-[#D4AF37]">
              DM
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold">About &amp; Support</span>
              <span className="block truncate text-[10px] text-emerald-100/75">
                Marketplace information, policies and useful links
              </span>
            </span>
          </span>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-emerald-100">
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        {isExpanded && (
          <div
            id="diaspora-footer-links"
            className="mt-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm animate-in fade-in slide-in-from-bottom-2"
          >
            <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
              <div className="space-y-2">
                <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Marketplace</h4>
                <a href="#marketplace" className="block text-xs text-slate-600 hover:text-[#FF6600]">All Listings</a>
                <a href="#african-groceries" className="block text-xs text-slate-600 hover:text-[#FF6600]">African Foods &amp; Spices</a>
                <a href="#cultural-wear" className="block text-xs text-slate-600 hover:text-[#FF6600]">Kente &amp; Agbada</a>
                <a href="#electronics" className="block text-xs text-slate-600 hover:text-[#FF6600]">Verified Gadgets</a>
                <button onClick={onOpenLocationModal} className="block text-left text-xs text-slate-600 hover:text-[#FF6600]">Shop by Country &amp; City</button>
              </div>

              <div className="space-y-2">
                <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Trust &amp; Safety</h4>
                <a href="#inspection-hubs" className="block text-xs text-slate-600 hover:text-[#FF6600]">Physical Inspection Hubs</a>
                <a href="#buyer-protection" className="block text-xs text-slate-600 hover:text-[#FF6600]">Buyer Protection</a>
                <a href="#remote-verification" className="block text-xs text-slate-600 hover:text-[#FF6600]">Remote Verification</a>
                <a href="#anti-fraud" className="block text-xs text-slate-600 hover:text-[#FF6600]">Anti-Counterfeit Screening</a>
                <a href="#dispute" className="block text-xs text-slate-600 hover:text-[#FF6600]">Dispute Resolution</a>
              </div>

              <div className="space-y-2">
                <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Selling</h4>
                <button onClick={onOpenPostAd} className="block text-left text-xs font-semibold text-[#FF6600] hover:text-orange-700">Post an Ad / Start Selling</button>
                <a href="#seller-hub" className="block text-xs text-slate-600 hover:text-[#FF6600]">Seller Dashboard &amp; Payouts</a>
                <button onClick={onOpenAndroidModal} className="flex items-center gap-1.5 text-xs text-slate-600 hover:text-[#FF6600]">
                  <Smartphone className="h-3.5 w-3.5" /> Get the Android App
                </button>
              </div>

              <div className="space-y-2">
                <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Help &amp; Legal</h4>
                <button onClick={() => onOpenLegal('terms')} className="block text-left text-xs text-slate-600 hover:text-[#FF6600]">Terms of Service</button>
                <button onClick={() => onOpenLegal('privacy')} className="block text-left text-xs text-slate-600 hover:text-[#FF6600]">Privacy &amp; Data Protection</button>
                <a href="#support" className="block text-xs text-slate-600 hover:text-[#FF6600]">Help &amp; Support Desk</a>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 text-[10px] text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <span>© {new Date().getFullYear()} Diaspora Mall International. All rights reserved.</span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Certified Diaspora Commerce Network
                <Globe className="ml-1 h-3.5 w-3.5 text-emerald-600" />
              </span>
            </div>
          </div>
        )}
      </div>
    </footer>
  );
};

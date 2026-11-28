import React from 'react';
import { ShieldCheck, Smartphone, Globe, Mail, Phone } from 'lucide-react';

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
  return (
    <footer className="bg-[#08291F] text-white pt-12 pb-24 md:pb-12 border-t border-emerald-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-12">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#10B981] to-[#D4AF37] p-0.5">
                <div className="w-full h-full bg-[#08291F] rounded-[10px] flex items-center justify-center">
                  <span className="font-extrabold text-xs text-[#D4AF37]">DM</span>
                </div>
              </div>
              <span className="text-xl font-bold tracking-tight">
                DIASPORA<span className="text-[#10B981] ml-1">MALL</span>
              </span>
            </div>

            <p className="text-xs text-emerald-200/80 leading-relaxed max-w-sm">
              Shop African. Sell globally. Trade with trust.
              The premium cross-border marketplace connecting African diaspora communities with verified sellers, 
              authentic artisans, and physical inspection hubs across Africa and worldwide.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={onOpenAndroidModal}
                className="flex items-center gap-2 px-3 py-2 bg-emerald-900/80 hover:bg-emerald-800 text-xs font-semibold text-white rounded-lg border border-emerald-700/40 transition-colors cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-[#D4AF37]" />
                <span>Download Android App (APK / PWA)</span>
              </button>
            </div>
          </div>

          {/* Column 2: Marketplace */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">Marketplace</h4>
            <ul className="space-y-2 text-xs text-emerald-100/80">
              <li><a href="#marketplace" className="hover:text-white transition-colors">All Listings</a></li>
              <li><a href="#african-groceries" className="hover:text-white transition-colors">African Foods & Spices</a></li>
              <li><a href="#cultural-wear" className="hover:text-white transition-colors">Authentic Kente & Agbada</a></li>
              <li><a href="#electronics" className="hover:text-white transition-colors">Verified Gadgets</a></li>
              <li>
                <button onClick={onOpenLocationModal} className="hover:text-white transition-colors text-left cursor-pointer">
                  Shop by Country & City
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Trust & Protection */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">Trust & Safety</h4>
            <ul className="space-y-2 text-xs text-emerald-100/80">
              <li><a href="#inspection-hubs" className="hover:text-white transition-colors">Physical Inspection Hubs</a></li>
              <li><a href="#buyer-protection" className="hover:text-white transition-colors">Escrow-Ready Protection</a></li>
              <li><a href="#remote-verification" className="hover:text-white transition-colors">Remote Verification Policy</a></li>
              <li><a href="#anti-fraud" className="hover:text-white transition-colors">Anti-Counterfeit Screening</a></li>
              <li><a href="#dispute" className="hover:text-white transition-colors">Dispute Resolution Window</a></li>
            </ul>
          </div>

          {/* Column 4: Sell & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">Selling & Contact</h4>
            <ul className="space-y-2 text-xs text-emerald-100/80">
              <li>
                <button onClick={onOpenPostAd} className="hover:text-white font-semibold text-[#10B981] transition-colors cursor-pointer">
                  Post an Ad / Start Selling
                </button>
              </li>
              <li><a href="#seller-hub" className="hover:text-white transition-colors">Seller Dashboard & Payouts</a></li>
              <li>
                <button onClick={() => onOpenLegal('terms')} className="hover:text-white transition-colors text-left cursor-pointer">
                  Terms of Service
                </button>
              </li>
              <li>
                <button onClick={() => onOpenLegal('privacy')} className="hover:text-white transition-colors text-left cursor-pointer">
                  Privacy & Data Protection
                </button>
              </li>
              <li><a href="#support" className="hover:text-white transition-colors">Help & Support Desk</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Notice & Copyright */}
        <div className="pt-6 border-t border-emerald-950 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-emerald-300/60">
          <p>© {new Date().getFullYear()} Diaspora Mall International. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Certified Diaspora Commerce Network</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Accra · Lagos · London · Nairobi · Atlanta · Paris</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

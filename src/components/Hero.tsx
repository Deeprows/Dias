import React from 'react';
import { ShieldCheck, Truck, ArrowRight, Sparkles, Building2 } from 'lucide-react';

interface HeroProps {
  onExploreClick: () => void;
  onSellClick: () => void;
  activeCity: string;
  activeCountry: string;
}

export const Hero: React.FC<HeroProps> = ({
  onExploreClick,
  onSellClick,
  activeCity,
  activeCountry,
}) => {
  return (
    <section className="relative bg-gradient-to-b from-[#0A3D2E] via-[#0C4736] to-[#0A3D2E] text-white pt-8 pb-12 sm:pb-16 overflow-hidden">
      {/* Subtle organic background mesh */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(#10B981_1px,transparent_1px)] [background-size:24px_24px]"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Brand Statement & Primary CTA */}
          <div className="lg:col-span-7 flex flex-col items-start z-10">
            {/* Editorial Lead-in (No pill badge, clean typography with subtle separator) */}
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 tracking-wide uppercase mb-3">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span>Verified Commerce Network</span>
              <span aria-hidden="true">·</span>
              <span>Hubs in {activeCity} & Worldwide</span>
            </div>

            {/* Headline with balanced wrap */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight mb-4 text-balance">
              Your community. Your marketplace. Everywhere.
            </h1>

            {/* Supporting Prose */}
            <p className="text-base sm:text-lg text-emerald-100/90 leading-relaxed max-w-2xl mb-8">
              Discover authentic products, support verified African artisans and sellers, 
              and shop with confidence through physical inspection hubs in Africa, the UK, Europe, and North America.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto mb-8">
              <button
                onClick={onExploreClick}
                className="w-full sm:w-auto px-6 py-3.5 bg-[#D4AF37] hover:bg-[#E2BE46] text-slate-900 font-bold text-sm rounded-xl shadow-lg shadow-black/20 flex items-center justify-center gap-2 transition-transform active:scale-98 cursor-pointer"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                onClick={onSellClick}
                className="w-full sm:w-auto px-6 py-3.5 bg-emerald-900/90 hover:bg-emerald-800 text-white font-semibold text-sm rounded-xl border border-emerald-600/50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <span>Start Selling</span>
              </button>
            </div>

            {/* Core Trust Pillars Strip (Natural editorial proof points) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full pt-6 border-t border-emerald-800/60">
              <div className="flex items-start gap-2.5">
                <Building2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Physical Hub Testing</h4>
                  <p className="text-[11px] text-emerald-200/80">Every eligible order examined by trained inspectors</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Buyer Protection</h4>
                  <p className="text-[11px] text-emerald-200/80">Zero payments captured until verification passes</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Truck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-white">Global Diaspora Logistics</h4>
                  <p className="text-[11px] text-emerald-200/80">Seamless local collection & international shipping</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Hero High-Fidelity Showcase */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-emerald-700/40 bg-emerald-950 group">
              <img
                src="/src/assets/images/hero_diaspora_marketplace_1795697666753.jpg"
                alt="Diaspora Mall authentic artisan textiles, leathercraft, and gourmet spices"
                className="w-full h-[320px] sm:h-[400px] object-cover group-hover:scale-102 transition-transform duration-500"
                referrerPolicy="no-referrer"
              />
              {/* Measured contrast scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"></div>

              {/* Floating Verified Badge Overlay */}
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-white">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                    <span>Certified Diaspora Artisan Collective</span>
                  </div>
                  <span className="text-[10px] text-slate-300 font-mono">ID: DM-HUB-VERIFIED</span>
                </div>
                <p className="text-xs text-slate-200 line-clamp-1">
                  Handcrafted Kente, pure cold-pressed oils, and bespoke African luxury goods.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

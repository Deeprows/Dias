import React from 'react';
import { ArrowLeft, ChevronRight, Compass, Flame, Grid3X3, MapPin, Search, Sparkles, TrendingUp } from 'lucide-react';
import type { Category } from '../types';

interface CategoryLandingPageProps {
  category: Category;
  listingCount: number;
  selectedSubcategory: string;
  onSelectSubcategory: (subcategory: string) => void;
  onBack: () => void;
  isTrending?: boolean;
}

const categoryCopy: Record<string, { eyebrow: string; description: string; accent: string }> = {
  trending: { eyebrow: 'WHAT PEOPLE ARE EXPLORING', description: 'Discover popular finds and listings getting attention across the Dias marketplace.', accent: 'from-orange-500 to-rose-500' },
  vehicles: { eyebrow: 'MOVE WITH CONFIDENCE', description: 'Explore cars, motorcycles, buses, vehicle parts and heavy equipment from sellers across the community.', accent: 'from-blue-600 to-cyan-500' },
  property: { eyebrow: 'FIND YOUR PLACE', description: 'Browse homes, apartments, land and commercial property for rent or sale.', accent: 'from-amber-500 to-orange-500' },
  phones: { eyebrow: 'SMARTER CONNECTIONS', description: 'Find mobile phones, tablets, wearables and accessories for work and everyday life.', accent: 'from-indigo-600 to-violet-500' },
  electronics: { eyebrow: 'TECH FOR EVERY DAY', description: 'Discover computers, TVs, audio equipment and useful electronics.', accent: 'from-sky-600 to-blue-500' },
  home: { eyebrow: 'MAKE YOUR SPACE YOURS', description: 'Shop furniture, appliances, kitchen essentials and home accessories.', accent: 'from-teal-600 to-emerald-500' },
  fashion: { eyebrow: 'EXPRESS YOUR STYLE', description: 'Explore clothing, shoes, bags, traditional attire, watches and jewellery.', accent: 'from-pink-600 to-rose-500' },
  beauty: { eyebrow: 'CARE, BEAUTY & WELLNESS', description: 'Browse skincare, hair care, makeup, fragrances and personal-care products.', accent: 'from-fuchsia-600 to-purple-500' },
  services: { eyebrow: 'FIND THE RIGHT PROFESSIONAL', description: 'Connect with service providers and specialists for personal and business needs.', accent: 'from-emerald-700 to-teal-500' },
  repair: { eyebrow: 'TOOLS, TRADES & MATERIALS', description: 'Find building materials, plumbing supplies, electrical equipment and tools.', accent: 'from-orange-600 to-amber-500' },
  commercial: { eyebrow: 'POWER YOUR BUSINESS', description: 'Explore commercial, industrial, catering, medical and business equipment.', accent: 'from-slate-700 to-slate-500' },
  leisure: { eyebrow: 'MAKE TIME FOR WHAT YOU LOVE', description: 'Discover fitness gear, sports equipment, books, games and musical instruments.', accent: 'from-emerald-600 to-lime-500' },
  babies: { eyebrow: 'LITTLE THINGS THAT MATTER', description: 'Shop baby essentials, children’s clothing, shoes, toys and accessories.', accent: 'from-rose-500 to-orange-400' },
  groceries: { eyebrow: 'FRESH FINDS & FARM NEEDS', description: 'Explore groceries, agricultural supplies, livestock and farm equipment.', accent: 'from-lime-600 to-emerald-500' },
  animals: { eyebrow: 'PETS & ANIMAL CARE', description: 'Find pets, animal supplies and accessories from community sellers.', accent: 'from-amber-600 to-yellow-500' },
  'skills-portfolios': { eyebrow: 'TALENT ACROSS THE DIASPORA', description: 'Meet skilled professionals, artisans and specialists. Explore their work, experience and portfolios.', accent: 'from-emerald-800 to-teal-500' },
};

export const CategoryLandingPage: React.FC<CategoryLandingPageProps> = ({
  category, listingCount, selectedSubcategory, onSelectSubcategory, onBack, isTrending = false,
}) => {
  const copy = categoryCopy[category.id] || {
    eyebrow: 'EXPLORE THE DIAS MARKETPLACE',
    description: `Discover ${category.name.toLowerCase()} listings from sellers across the Dias community.`,
    accent: 'from-emerald-700 to-teal-500',
  };
  const Icon = isTrending ? TrendingUp : category.id === 'skills-portfolios' ? Sparkles : Compass;
  const displayTitle: Record<string, string> = { home: 'Home & Furniture', beauty: 'Beauty & Personal Care', groceries: 'Food & Agriculture', commercial: 'Commercial Equipment', repair: 'Repair & Construction' };

  return (
    <section className="px-3.5 pt-4 pb-2">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#07543f] mb-3">
        <ArrowLeft className="w-4 h-4" /> Back to marketplace
      </button>
      <div className={`relative overflow-hidden rounded-[24px] bg-gradient-to-br ${copy.accent} p-5 sm:p-7 text-white shadow-lg`}>
        <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full border-[24px] border-white/10" />
        <div className="absolute right-8 bottom-[-36px] opacity-10"><Icon className="w-44 h-44" /></div>
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[9px] font-black tracking-[.16em]">
            {isTrending ? <Flame className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            {copy.eyebrow}
          </div>
          <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight">{displayTitle[category.id] || category.name.replace(/&$/, '').trim()}</h1>
          <p className="mt-2 max-w-xl text-xs sm:text-sm leading-relaxed text-white/90">{copy.description}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5"><Grid3X3 className="w-3.5 h-3.5" /> {category.id === 'skills-portfolios' ? 'Professional directory' : `${listingCount.toLocaleString()} ${isTrending ? 'popular listings' : 'listings'}`}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5"><MapPin className="w-3.5 h-3.5" /> Across the Dias community</span>
          </div>
        </div>
      </div>

      {category.subcategories.length > 0 && (
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2 px-0.5">
            <h2 className="text-sm font-extrabold text-slate-900">Explore {category.name}</h2>
            <span className="text-[10px] text-slate-400 font-semibold">Choose a section</span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button onClick={() => onSelectSubcategory('')} className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-bold border ${!selectedSubcategory ? 'bg-[#07543f] text-white border-[#07543f]' : 'bg-white text-slate-600 border-slate-200'}`}>All {category.id === 'skills-portfolios' ? 'talents' : 'listings'}</button>
            {category.subcategories.map((subcategory) => (
              <button key={subcategory} onClick={() => onSelectSubcategory(selectedSubcategory === subcategory ? '' : subcategory)} className={`shrink-0 rounded-full px-4 py-2 text-[11px] font-bold border transition-colors ${selectedSubcategory === subcategory ? 'bg-[#07543f] text-white border-[#07543f]' : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'}`}>
                {subcategory}<ChevronRight className="inline w-3 h-3 ml-1" />
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-500">
        <Search className="w-4 h-4 text-[#07543f]" />
        <span>Use the search bar above to find a specific {category.id === 'skills-portfolios' ? 'professional or skill' : 'item'}.</span>
      </div>
    </section>
  );
};

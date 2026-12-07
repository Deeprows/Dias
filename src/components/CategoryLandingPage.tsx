import React from 'react';
import { ArrowLeft, ChevronRight, Compass, Flame, Grid3X3, MapPin, Search, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import type { Category } from '../types';

interface CategoryLandingPageProps {
  category: Category;
  listingCount: number;
  selectedSubcategory: string;
  onSelectSubcategory: (subcategory: string) => void;
  onBack: () => void;
  isTrending?: boolean;
}

const categoryCopy: Record<string, { eyebrow: string; description: string; accent: string; promise: string; highlights: string[] }> = {
  trending: { eyebrow: 'THE DIAS DISCOVERY EDIT', description: 'See what the community is viewing, saving and talking about. Trending listings are ranked by engagement, not simply by paid placement.', accent: 'from-orange-500 via-rose-500 to-pink-600', promise: 'Discover what is getting attention', highlights: ['Popular finds', 'Rising listings', 'Community favourites'] },
  vehicles: { eyebrow: 'MOVE WITH CONFIDENCE', description: 'Explore cars, motorcycles, buses, vehicle parts and heavy equipment from sellers across the community.', accent: 'from-blue-700 to-cyan-500', promise: 'Vehicles and mobility', highlights: ['Cars & SUVs', 'Motorcycles', 'Parts & accessories'] },
  property: { eyebrow: 'FIND YOUR PLACE', description: 'Browse homes, apartments, land and commercial property for rent or sale.', accent: 'from-amber-500 to-orange-600', promise: 'Spaces to live, work and invest', highlights: ['For rent', 'For sale', 'Land & commercial'] },
  phones: { eyebrow: 'SMARTER CONNECTIONS', description: 'Find mobile phones, tablets, wearables and accessories for work and everyday life.', accent: 'from-indigo-600 to-violet-600', promise: 'Stay connected', highlights: ['Smartphones', 'Tablets', 'Accessories'] },
  electronics: { eyebrow: 'TECH FOR EVERY DAY', description: 'Discover computers, TVs, audio equipment and useful electronics.', accent: 'from-sky-600 to-blue-700', promise: 'Technology for every space', highlights: ['Computers', 'TV & audio', 'Accessories'] },
  home: { eyebrow: 'MAKE YOUR SPACE YOURS', description: 'Shop furniture, appliances, kitchen essentials and home accessories.', accent: 'from-teal-600 to-emerald-700', promise: 'Make yourself at home', highlights: ['Furniture', 'Appliances', 'Home décor'] },
  fashion: { eyebrow: 'EXPRESS YOUR STYLE', description: 'Explore clothing, shoes, bags, traditional attire, watches and jewellery.', accent: 'from-pink-600 to-rose-600', promise: 'Style from across the community', highlights: ['Clothing', 'Shoes & bags', 'Traditional wear'] },
  beauty: { eyebrow: 'CARE, BEAUTY & WELLNESS', description: 'Browse skincare, hair care, makeup, fragrances and personal-care products.', accent: 'from-fuchsia-600 to-purple-700', promise: 'Everyday care and self-expression', highlights: ['Skincare', 'Hair care', 'Fragrance'] },
  services: { eyebrow: 'FIND THE RIGHT PROFESSIONAL', description: 'Connect with service providers and specialists for personal and business needs.', accent: 'from-emerald-700 to-teal-600', promise: 'Get help from skilled people', highlights: ['Business services', 'Home services', 'Professional support'] },
  repair: { eyebrow: 'TOOLS, TRADES & MATERIALS', description: 'Find building materials, plumbing supplies, electrical equipment and tools.', accent: 'from-orange-600 to-amber-500', promise: 'Build, fix and improve', highlights: ['Building materials', 'Tools', 'Repair services'] },
  commercial: { eyebrow: 'POWER YOUR BUSINESS', description: 'Explore commercial, industrial, catering, medical and business equipment.', accent: 'from-slate-700 to-slate-500', promise: 'Equipment for growing businesses', highlights: ['Industrial', 'Catering', 'Office & medical'] },
  leisure: { eyebrow: 'MAKE TIME FOR WHAT YOU LOVE', description: 'Discover fitness gear, sports equipment, books, games and musical instruments.', accent: 'from-emerald-600 to-lime-600', promise: 'Explore your interests', highlights: ['Sports & fitness', 'Books & games', 'Music'] },
  babies: { eyebrow: 'LITTLE THINGS THAT MATTER', description: 'Shop baby essentials, children’s clothing, shoes, toys and accessories.', accent: 'from-rose-500 to-orange-400', promise: 'For growing families', highlights: ['Baby essentials', 'Kids fashion', 'Toys'] },
  groceries: { eyebrow: 'FRESH FINDS & FARM NEEDS', description: 'Explore groceries, agricultural supplies, livestock and farm equipment.', accent: 'from-lime-600 to-emerald-700', promise: 'Food, farming and supplies', highlights: ['Groceries', 'Farm produce', 'Agricultural tools'] },
  animals: { eyebrow: 'PETS & ANIMAL CARE', description: 'Find pets, animal supplies and accessories from community sellers.', accent: 'from-amber-600 to-yellow-500', promise: 'Care for your animals', highlights: ['Pets', 'Feed & supplies', 'Accessories'] },
  'skills-portfolios': { eyebrow: 'TALENT ACROSS THE DIASPORA', description: 'Meet skilled professionals, artisans and specialists. Review their experience, services and work samples before reaching out.', accent: 'from-emerald-900 via-teal-800 to-emerald-600', promise: 'Discover people and the work they do', highlights: ['Skilled professionals', 'Work portfolios', 'Direct enquiries'] },
};

const displayTitle: Record<string, string> = {
  home: 'Home, Furniture & Living',
  beauty: 'Beauty & Personal Care',
  groceries: 'Food & Agriculture',
  commercial: 'Commercial Equipment',
  repair: 'Repair & Construction',
  'skills-portfolios': 'Skills & Portfolios',
};

export const CategoryLandingPage: React.FC<CategoryLandingPageProps> = ({
  category, listingCount, selectedSubcategory, onSelectSubcategory, onBack, isTrending = false,
}) => {
  const copy = categoryCopy[category.id] || {
    eyebrow: 'EXPLORE THE DIAS MARKETPLACE',
    description: `Discover ${category.name.toLowerCase()} listings from sellers across the Dias community.`,
    accent: 'from-emerald-700 to-teal-500',
    promise: 'Explore listings from the community',
    highlights: ['Browse listings', 'Compare options', 'Contact sellers'],
  };
  const isSkills = category.id === 'skills-portfolios';
  const Icon = isTrending ? TrendingUp : isSkills ? Sparkles : Compass;
  const title = displayTitle[category.id] || category.name.replace(/&$/, '').trim();

  return (
    <section className="px-3.5 pt-4 pb-3 space-y-4">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-[#07543f]">
        <ArrowLeft className="w-4 h-4" /> Back to marketplace
      </button>

      <div className={`relative isolate overflow-hidden rounded-[26px] bg-gradient-to-br ${copy.accent} p-5 sm:p-8 text-white shadow-lg`}>
        <div className="absolute -right-10 -top-12 -z-10 h-56 w-56 rounded-full border-[28px] border-white/10" />
        <div className="absolute -right-2 bottom-[-42px] -z-10 opacity-[.12]"><Icon className="h-48 w-48" /></div>
        <div className="relative max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1.5 text-[9px] font-black tracking-[.16em]">
            {isTrending ? <Flame className="h-3.5 w-3.5" /> : isSkills ? <Sparkles className="h-3.5 w-3.5" /> : <Compass className="h-3.5 w-3.5" />}
            {copy.eyebrow}
          </div>
          <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/90 sm:text-sm">{copy.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-[10px] font-bold"><Grid3X3 className="h-3.5 w-3.5" /> {isSkills ? 'Professional directory' : `${listingCount.toLocaleString()} ${isTrending ? 'trending listings' : 'listings'}`}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-[10px] font-bold"><MapPin className="h-3.5 w-3.5" /> Dias community</span>
            {isSkills && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-[10px] font-bold"><ShieldCheck className="h-3.5 w-3.5" /> Profile details & work samples</span>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {copy.highlights.map((item, index) => (
          <div key={item} className="min-w-0 rounded-xl border border-slate-200 bg-white px-2.5 py-3 text-center shadow-sm">
            <span className="mx-auto mb-1.5 grid h-7 w-7 place-items-center rounded-lg bg-emerald-50 text-[#07543f] text-[10px] font-black">{String(index + 1).padStart(2, '0')}</span>
            <span className="block text-[10px] font-extrabold leading-tight text-slate-800">{item}</span>
          </div>
        ))}
      </div>

      {category.subcategories.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Browse {isSkills ? 'specialisms' : 'subcategories'}</h2>
              <p className="mt-0.5 text-[10px] text-slate-500">Narrow your results to what you need</p>
            </div>
            <span className="text-[10px] font-bold text-slate-400">{category.subcategories.length} sections</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button onClick={() => onSelectSubcategory('')} className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-bold ${!selectedSubcategory ? 'border-[#07543f] bg-[#07543f] text-white' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>All {isSkills ? 'talents' : 'listings'}</button>
            {category.subcategories.map((subcategory) => (
              <button key={subcategory} onClick={() => onSelectSubcategory(selectedSubcategory === subcategory ? '' : subcategory)} className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-bold transition-colors ${selectedSubcategory === subcategory ? 'border-[#07543f] bg-[#07543f] text-white' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-300'}`}>
                {subcategory}<ChevronRight className="ml-1 inline h-3 w-3" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-xl border border-emerald-100 bg-emerald-50/80 px-3.5 py-3 text-[11px] text-emerald-950">
        <Search className="mt-0.5 h-4 w-4 shrink-0 text-[#07543f]" />
        <div><strong className="block font-extrabold">{copy.promise}</strong><span className="mt-0.5 block leading-relaxed text-emerald-900/80">Use the Dias search bar above to search within this section. Choose a subcategory to refine the listings below.</span></div>
      </div>
    </section>
  );
};

import React from 'react';
import { 
  PlusCircle, 
  Flame, 
  Car, 
  Home, 
  Smartphone, 
  Laptop, 
  Armchair, 
  Shirt, 
  Sparkles, 
  Wrench, 
  HardHat, 
  Cog, 
  Activity, 
  Smile, 
  ShoppingBag,
  BriefcaseBusiness, 
  Dog 
} from 'lucide-react';
import { Category } from '../types';

interface CategoryGridProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  onOpenPostAd: () => void;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({
  selectedCategoryId,
  onSelectCategory,
  onOpenPostAd,
}) => {
  const categoryTiles = [
    {
      id: 'post-ad',
      name: 'Post ad',
      isAction: true,
      icon: (
        <div className="w-10 h-10 rounded-xl bg-[#FDBA74] flex items-center justify-center text-white shadow-xs">
          <PlusCircle className="w-6 h-6 stroke-[2.5]" />
        </div>
      ),
      bg: 'bg-[#FFEDD5]',
    },
    {
      id: 'trending',
      name: 'Trending',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-500">
          <Flame className="w-6 h-6 fill-orange-500" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'skills-portfolios',
      name: 'Skills & Portfolios',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
          <BriefcaseBusiness className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#FFF7E8]',
    },
    {
      id: 'vehicles',
      name: 'Vehicles',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
          <Car className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'property',
      name: 'Property',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
          <Home className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'phones',
      name: 'Phones & Tablets',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-600">
          <Smartphone className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'electronics',
      name: 'Electronics',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-sky-100 flex items-center justify-center text-sky-600">
          <Laptop className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'home',
      name: 'Home, Furniture &',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-teal-100 flex items-center justify-center text-teal-700">
          <Armchair className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'fashion',
      name: 'Fashion',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-500">
          <Shirt className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'beauty',
      name: 'Beauty & Personal',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
          <Sparkles className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'services',
      name: 'Services',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-slate-200 flex items-center justify-center text-slate-700">
          <Wrench className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'repair',
      name: 'Repair & Construction',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-yellow-100 flex items-center justify-center text-yellow-600">
          <HardHat className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'commercial',
      name: 'Commercial Equipment &',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-zinc-200 flex items-center justify-center text-zinc-700">
          <Cog className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'leisure',
      name: 'Leisure & Activities',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
          <Activity className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'babies',
      name: 'Babies & Kids',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600">
          <Smile className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'groceries',
      name: 'Food, Agriculture &',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-lime-100 flex items-center justify-center text-lime-700">
          <ShoppingBag className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
    {
      id: 'animals',
      name: 'Animals & Pets',
      icon: (
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-amber-800">
          <Dog className="w-6 h-6" />
        </div>
      ),
      bg: 'bg-[#EBF2F7]',
    },
  ];

  return (
    <div className="dias-category-section p-4 sm:p-5 bg-white border-b border-slate-100">
      <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-8 gap-3 sm:gap-4 max-w-7xl mx-auto">
        {categoryTiles.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => {
                if (cat.isAction) {
                  onOpenPostAd();
                } else {
                  onSelectCategory(isSelected ? '' : cat.id);
                }
              }}
              className="flex flex-col items-center text-center group cursor-pointer"
            >
              <div
                className={`w-full aspect-square rounded-[20px] flex items-center justify-center transition-all shadow-[inset_0_0_0_1px_rgba(0,0,0,0.025)] ${cat.bg} ${
                  isSelected ? 'ring-2 ring-[#00B53F] shadow-sm' : 'hover:opacity-90'
                }`}
              >
                {cat.icon}
              </div>
              <span
                className={`text-[11px] leading-tight font-medium mt-1.5 line-clamp-2 px-0.5 ${
                  isSelected ? 'text-[#00B53F] font-bold' : 'text-slate-800'
                }`}
              >
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

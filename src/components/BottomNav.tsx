import React from 'react';
import { Home, Bookmark, PlusCircle, MessageSquare, User } from 'lucide-react';

type Tab = 'home' | 'saved' | 'sell' | 'messages' | 'profile' | 'orders';

interface BottomNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  savedCount: number;
  unreadMessagesCount: number;
}

const Badge: React.FC<{ count: number }> = ({ count }) => (
  <span className="absolute -top-1.5 -right-3 min-w-[20px] h-5 px-1 bg-[#FF6600] text-white text-[11px] font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
    {count > 99 ? '99+' : count}
  </span>
);

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  savedCount,
  unreadMessagesCount,
}) => {
  const itemClass = (tab: Tab) =>
    `flex flex-col items-center justify-center gap-1 h-full transition-colors cursor-pointer active:scale-95 ${
      activeTab === tab ? 'text-[#FF6600]' : 'text-slate-400 hover:text-slate-700'
    }`;

  const labelClass = (tab: Tab) =>
    `text-xs leading-none ${activeTab === tab ? 'font-bold' : 'font-semibold'}`;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] px-2 w-full"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-5 items-center h-[72px]">
        {/* Home */}
        <button onClick={() => onTabChange('home')} className={itemClass('home')}>
          <Home className={`w-6 h-6 ${activeTab === 'home' ? 'stroke-[2.4]' : 'stroke-2'}`} />
          <span className={labelClass('home')}>Home</span>
        </button>

        {/* Saved */}
        <button onClick={() => onTabChange('saved')} className={itemClass('saved')}>
          <span className="relative">
            <Bookmark
              className={`w-6 h-6 ${activeTab === 'saved' ? 'fill-orange-500 stroke-[2.4]' : 'stroke-2'}`}
            />
            {savedCount > 0 && <Badge count={savedCount} />}
          </span>
          <span className={labelClass('saved')}>Saved</span>
        </button>

        {/* Sell (raised centre action) */}
        <button
          onClick={() => onTabChange('sell')}
          className="flex flex-col items-center justify-end h-full -mt-9 cursor-pointer group"
          aria-label="Sell an item"
        >
          <span className="flex items-center justify-center w-[58px] h-[58px] rounded-2xl bg-white shadow-[0_6px_18px_rgba(255,102,0,0.35)] group-active:scale-95 transition-transform">
            <span className="flex items-center justify-center w-[50px] h-[50px] rounded-xl bg-gradient-to-b from-[#FF7A1F] to-[#FF6600] text-white">
              <PlusCircle className="w-7 h-7 stroke-[2]" />
            </span>
          </span>
          <span className="text-xs font-extrabold text-[#FF6600] leading-none mt-1.5 mb-2">SELL</span>
        </button>

        {/* Messages */}
        <button onClick={() => onTabChange('messages')} className={itemClass('messages')}>
          <span className="relative">
            <MessageSquare
              className={`w-6 h-6 ${activeTab === 'messages' ? 'stroke-[2.4]' : 'stroke-2'}`}
            />
            {unreadMessagesCount > 0 && <Badge count={unreadMessagesCount} />}
          </span>
          <span className={labelClass('messages')}>Messages</span>
        </button>

        {/* Profile */}
        <button onClick={() => onTabChange('profile')} className={itemClass('profile')}>
          <User className={`w-6 h-6 ${activeTab === 'profile' ? 'stroke-[2.4]' : 'stroke-2'}`} />
          <span className={labelClass('profile')}>Profile</span>
        </button>
      </div>
    </nav>
  );
};

import React from 'react';
import { Home, Bookmark, PlusCircle, MessageSquare, User } from 'lucide-react';

interface BottomNavProps {
  activeTab: 'home' | 'saved' | 'sell' | 'messages' | 'profile';
  onTabChange: (tab: 'home' | 'saved' | 'sell' | 'messages' | 'profile') => void;
  savedCount: number;
  unreadMessagesCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,
  savedCount,
  unreadMessagesCount,
}) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200/90 shadow-lg px-2 max-w-[430px] mx-auto">
      <div className="grid grid-cols-5 items-center h-14">
        {/* Home */}
        <button
          onClick={() => onTabChange('home')}
          className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer active:scale-95 ${
            activeTab === 'home' ? 'text-[#FF6600]' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Home className={`w-5 h-5 ${activeTab === 'home' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] font-semibold mt-0.5">Home</span>
        </button>

        {/* Saved */}
        <button
          onClick={() => onTabChange('saved')}
          className={`relative flex flex-col items-center justify-center py-1 transition-colors cursor-pointer active:scale-95 ${
            activeTab === 'saved' ? 'text-[#FF6600]' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <Bookmark className={`w-5 h-5 ${activeTab === 'saved' ? 'fill-orange-600 stroke-[2.5]' : 'stroke-2'}`} />
          {savedCount > 0 && (
            <span className="absolute top-1 right-3 min-w-[16px] h-4 px-1 bg-[#FF6600] text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-xs">
              {savedCount}
            </span>
          )}
          <span className="text-[10px] font-semibold mt-0.5">Saved</span>
        </button>

        {/* Sell Button (Center Highlighted Floating Action) */}
        <button
          onClick={() => onTabChange('sell')}
          className="flex flex-col items-center justify-center -mt-3.5 cursor-pointer group active:scale-95"
        >
          <div className="w-12 h-12 rounded-full bg-[#FF6600] flex items-center justify-center text-white shadow-md shadow-orange-900/20 group-active:scale-90 transition-transform border-2 border-white">
            <PlusCircle className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="text-[10px] font-bold text-[#FF6600] mt-0.5">SELL</span>
        </button>

        {/* Messages */}
        <button
          onClick={() => onTabChange('messages')}
          className={`relative flex flex-col items-center justify-center py-1 transition-colors cursor-pointer active:scale-95 ${
            activeTab === 'messages' ? 'text-[#FF6600]' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <MessageSquare className={`w-5 h-5 ${activeTab === 'messages' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          {unreadMessagesCount > 0 && (
            <span className="absolute top-1 right-3 min-w-[16px] h-4 px-1 bg-amber-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-xs">
              {unreadMessagesCount}
            </span>
          )}
          <span className="text-[10px] font-semibold mt-0.5">Messages</span>
        </button>

        {/* Profile */}
        <button
          onClick={() => onTabChange('profile')}
          className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer active:scale-95 ${
            activeTab === 'profile' ? 'text-[#FF6600]' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          <User className={`w-5 h-5 ${activeTab === 'profile' ? 'stroke-[2.5]' : 'stroke-2'}`} />
          <span className="text-[10px] font-semibold mt-0.5">Profile</span>
        </button>
      </div>
    </nav>
  );
};

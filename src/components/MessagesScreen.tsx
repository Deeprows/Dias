import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  Send,
  CheckCheck,
  ShieldCheck,
  ArrowLeft,
  Phone,
  MoreVertical,
  MessageSquare,
  X,
  ChevronRight,
} from 'lucide-react';
import { Product } from '../types';

interface Message {
  id: string;
  sender: 'user' | 'seller';
  text: string;
  timestamp: string;
}

interface Conversation {
  id: string;
  storeName: string;
  storeLogo: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
  productId?: string;
  sellerId?: string;
  productTitle: string;
  productPrice: string;
  productImage: string;
  messages: Message[];
}

interface MessagesScreenProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onViewProfile?: (sellerId: string) => void;
}

type InboxFilter = 'all' | 'unread';

const nowTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export const MessagesScreen: React.FC<MessagesScreenProps> = ({ products, onSelectProduct, onViewProfile }) => {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'conv-1',
      storeName: 'Ikeja Certified Wheels',
      storeLogo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
      lastMessage: 'Yes, the Mercedes G-Class is available for inspection at our Ikeja Hub.',
      time: '10:42 AM',
      unreadCount: 1,
      productId: products[0]?.id,
      sellerId: products[0]?.seller.id,
      productTitle: 'Mercedes-Benz G-Class 2014 Gray',
      productPrice: '₦ 60,000,000',
      productImage: products[0]?.images[0] || 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=300',
      messages: [
        { id: 'm1', sender: 'user', text: 'Hello, is this car still available and customs duty fully paid?', timestamp: '10:30 AM' },
        { id: 'm2', sender: 'seller', text: 'Yes, the Mercedes G-Class is available for inspection at our Ikeja Hub.', timestamp: '10:42 AM' },
      ],
    },
    {
      id: 'conv-2',
      storeName: 'Abuja Luxury Interiors',
      storeLogo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
      lastMessage: 'We can ship the velvet sofa to your London address via air freight in 4 days.',
      time: 'Yesterday',
      unreadCount: 0,
      productId: products[1]?.id,
      sellerId: products[1]?.seller.id,
      productTitle: 'Modern Royal Velvet Sofa Set',
      productPrice: '₦ 1,850,000',
      productImage: products[1]?.images[0] || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=300',
      messages: [
        { id: 'm20', sender: 'user', text: 'Do you ship furniture internationally to the UK?', timestamp: 'Yesterday' },
        { id: 'm21', sender: 'seller', text: 'We can ship the velvet sofa to your London address via air freight in 4 days.', timestamp: 'Yesterday' },
      ],
    },
  ]);

  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [isSellerTyping, setIsSellerTyping] = useState(false);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Ref mirror so the delayed reply knows whether the chat is still open
  const activeConvIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeConvIdRef.current = activeConvId;
  }, [activeConvId]);

  const activeConv = conversations.find((c) => c.id === activeConvId);
  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + c.unreadCount, 0),
    [conversations]
  );

  // Keep the newest message in view
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConv?.messages.length, isSellerTyping]);

  // Clean up any pending simulated reply on unmount
  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  const openConversation = (id: string) => {
    setActiveConvId(id);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c))
    );
  };

  const closeConversation = () => {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setIsSellerTyping(false);
    setActiveConvId(null);
    setInputText('');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConvId) return;

    const convId = activeConvId;
    const newMsg: Message = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: inputText.trim(),
      timestamp: nowTime(),
    };

    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === convId
          ? { ...conv, lastMessage: newMsg.text, time: 'Just now', messages: [...conv.messages, newMsg] }
          : conv
      )
    );
    setInputText('');
    setIsSellerTyping(true);

    // Simulate seller automatic reply
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    replyTimerRef.current = setTimeout(() => {
      const replyMsg: Message = {
        id: 'reply-' + Date.now(),
        sender: 'seller',
        text: 'Thank you for your message! Our team will get back to you shortly with more details.',
        timestamp: nowTime(),
      };
      setIsSellerTyping(false);
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId
            ? {
                ...conv,
                lastMessage: replyMsg.text,
                time: 'Just now',
                messages: [...conv.messages, replyMsg],
                // If the buyer already left the chat, flag the reply as unread
                unreadCount: convId === activeConvIdRef.current ? 0 : conv.unreadCount + 1,
              }
            : conv
        )
      );
    }, 2500);
  };

  const openProduct = (conv: Conversation) => {
    const product = products.find((p) => p.id === conv.productId);
    if (product) onSelectProduct(product);
  };

  const filteredConversations = conversations.filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.storeName.toLowerCase().includes(q) ||
      c.productTitle.toLowerCase().includes(q) ||
      c.lastMessage.toLowerCase().includes(q);
    const matchesFilter = filter === 'all' || c.unreadCount > 0;
    return matchesSearch && matchesFilter;
  });

  /* ───────────────────────── CHAT VIEW ───────────────────────── */
  if (activeConv) {
    return (
      <div className="flex flex-col h-[calc(100dvh-250px)] min-h-[420px] bg-[#FAF8F5]">
        {/* Active Chat Header */}
        <div className="bg-white px-3 py-3 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={closeConversation}
              className="p-1.5 -ml-1 text-[#FF6600] rounded-full hover:bg-orange-50 cursor-pointer"
              aria-label="Back to inbox"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div
              className={`flex items-center gap-3 min-w-0 ${activeConv.sellerId && onViewProfile ? 'cursor-pointer' : ''}`}
              onClick={() => activeConv.sellerId && onViewProfile?.(activeConv.sellerId)}
            >
            <img
              src={activeConv.storeLogo}
              alt=""
              className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1">
                <span className="truncate">{activeConv.storeName}</span>
                <ShieldCheck className="w-4 h-4 text-[#FF6600] shrink-0" />
              </h4>
              <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                {isSellerTyping ? 'typing…' : 'Online · Verified Seller'}
              </p>
            </div>
            </div>
          </div>

          <div className="flex items-center gap-1 text-slate-600">
            <a href="tel:+2348029183340" className="p-2 hover:bg-slate-100 rounded-full" aria-label="Call seller">
              <Phone className="w-4 h-4 text-[#FF6600]" />
            </a>
            <button className="p-2 hover:bg-slate-100 rounded-full cursor-pointer" aria-label="More options">
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Product Reference Banner */}
        <button
          type="button"
          onClick={() => openProduct(activeConv)}
          className="w-full text-left bg-orange-50 px-3 py-2.5 border-b border-orange-200 flex items-center gap-3 hover:bg-orange-100/70 transition-colors cursor-pointer"
        >
          <img
            src={activeConv.productImage}
            alt=""
            className="w-11 h-11 rounded-xl object-cover border border-orange-200 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">{activeConv.productTitle}</p>
            <p className="text-xs font-extrabold text-[#FF6600]">{activeConv.productPrice}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-orange-400 shrink-0" />
        </button>

        {/* Messages Thread */}
        <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
          {activeConv.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-sm ${
                  msg.sender === 'user'
                    ? 'bg-[#FF6600] text-white rounded-br-md'
                    : 'bg-white text-slate-900 border border-slate-200 rounded-bl-md'
                }`}
              >
                <p>{msg.text}</p>
                <div
                  className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${
                    msg.sender === 'user' ? 'text-orange-100' : 'text-slate-400'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {msg.sender === 'user' && <CheckCheck className="w-3.5 h-3.5 text-white" />}
                </div>
              </div>
            </div>
          ))}

          {isSellerTyping && (
            <div className="flex items-start">
              <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm flex items-center gap-1">
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSendMessage}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message to seller..."
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
            required
          />
          <button
            type="submit"
            className="w-11 h-11 bg-[#FF6600] hover:bg-[#E05A00] text-white rounded-2xl flex items-center justify-center transition-colors cursor-pointer shadow-md shadow-orange-500/30 active:scale-95"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  /* ───────────────────────── INBOX LIST ───────────────────────── */
  return (
    <div className="px-4 pt-4 pb-6 space-y-3.5">
      {/* Title row */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Messages</h2>
        <span className="text-xs bg-orange-100 text-[#FF6600] font-bold px-2.5 py-1 rounded-full">
          {conversations.length} Active
        </span>
      </div>

      {/* Search Conversations */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search conversations..."
          className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            aria-label="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* All / Unread filter */}
      <div className="flex items-center gap-2">
        {(['all', 'unread'] as InboxFilter[]).map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FF6600] text-white shadow-sm shadow-orange-500/30'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-orange-300'
              }`}
            >
              {f === 'all' ? 'All' : `Unread${totalUnread > 0 ? ` (${totalUnread})` : ''}`}
            </button>
          );
        })}
      </div>

      {/* Conversations List */}
      <div className="space-y-3">
        {filteredConversations.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">
              {filter === 'unread' && !searchQuery ? "You're all caught up" : 'No conversations found'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {filter === 'unread' && !searchQuery
                ? 'No unread messages right now.'
                : 'Chat with sellers from any product listing page.'}
            </p>
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const unread = conv.unreadCount > 0;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => openConversation(conv.id)}
                className="w-full text-left px-4 py-4 bg-white rounded-[22px] border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.05)] hover:border-orange-300 hover:shadow-[0_4px_14px_rgba(255,102,0,0.12)] active:scale-[0.99] transition-all flex items-center gap-4 cursor-pointer"
              >
                {/* Avatar + unread badge */}
                <div className="relative shrink-0">
                  <img
                    src={conv.storeLogo}
                    alt=""
                    className="w-[68px] h-[68px] rounded-full object-cover border border-slate-200"
                  />
                  {unread && (
                    <span className="absolute -top-1 -right-1 min-w-[26px] h-[26px] px-1 bg-[#FF6600] text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>

                {/* Text */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-base font-bold text-slate-900 truncate flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{conv.storeName}</span>
                      <ShieldCheck className="w-4 h-4 text-[#FF6600] shrink-0" />
                    </h4>
                    <span
                      className={`text-[13px] shrink-0 ${
                        unread ? 'text-[#FF6600] font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {conv.time}
                    </span>
                  </div>
                  <p className="text-[15px] font-semibold text-[#FF6600] truncate mt-0.5">
                    {conv.productTitle}
                  </p>
                  <p
                    className={`text-sm truncate mt-0.5 ${
                      unread ? 'text-slate-800 font-medium' : 'text-slate-500'
                    }`}
                  >
                    {conv.lastMessage}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

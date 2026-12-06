import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, Send, CheckCheck, ShieldCheck, ArrowLeft, MessageSquare, X, ChevronRight,
} from 'lucide-react';
import { Product } from '../types';
import {
  markMarketplaceConversationRead,
  subscribeMarketplaceConversations,
  subscribeMarketplaceMessages,
  sendMarketplaceMessage,
  type MarketplaceConversation,
  type MarketplaceChatMessage,
} from '../lib/marketplace';

interface MessagesScreenProps {
  userId: string | null;
  userName: string;
  products: Product[];
  initialConversationId?: string | null;
  onInitialConversationHandled?: () => void;
  onSelectProduct: (product: Product) => void;
  onViewProfile?: (sellerId: string) => void;
}

type InboxFilter = 'all' | 'unread';

const displayTime = (value: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString([], { day: 'numeric', month: 'short' });
};

export const MessagesScreen: React.FC<MessagesScreenProps> = ({
  userId,
  userName,
  products,
  initialConversationId,
  onInitialConversationHandled,
  onSelectProduct,
  onViewProfile,
}) => {
  const [conversations, setConversations] = useState<MarketplaceConversation[]>([]);
  const [messages, setMessages] = useState<MarketplaceChatMessage[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId || null);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userId) {
      setConversations([]);
      return;
    }
    return subscribeMarketplaceConversations(userId, setConversations, (err) => {
      console.error('Messages inbox could not be loaded:', err);
      setError(err.message || 'Your messages could not be loaded.');
    });
  }, [userId]);

  useEffect(() => {
    if (initialConversationId) {
      setActiveConvId(initialConversationId);
      onInitialConversationHandled?.();
    }
  }, [initialConversationId, onInitialConversationHandled]);

  useEffect(() => {
    setMessages([]);
    if (!activeConvId || !userId) return;
    const conversation = conversations.find((item) => item.id === activeConvId);
    if (!conversation) return;
    const stop = subscribeMarketplaceMessages(activeConvId, setMessages, (err) => {
      console.error('Conversation messages could not be loaded:', err);
      setError(err.message || 'Messages could not be loaded.');
    });
    void markMarketplaceConversationRead(activeConvId, userId).catch((err) => {
      console.error('Conversation read state could not be updated:', err);
    });
    return stop;
  }, [activeConvId, userId, conversations]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const activeConv = conversations.find((item) => item.id === activeConvId) || null;
  const totalUnread = useMemo(
    () => conversations.reduce((sum, item) => sum + Number(item.unreadCountByUid?.[userId || ''] || 0), 0),
    [conversations, userId],
  );

  const closeConversation = () => {
    setActiveConvId(null);
    setInputText('');
    setError(null);
  };

  const handleSendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId || !activeConvId || !inputText.trim() || sending) return;
    const message = inputText.trim();
    setSending(true);
    setError(null);
    try {
      await sendMarketplaceMessage(activeConvId, userId, message);
      setInputText('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your message could not be sent. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const openProduct = (conversation: MarketplaceConversation) => {
    const product = products.find((item) => item.id === conversation.productId);
    if (product) onSelectProduct(product);
  };

  const filteredConversations = conversations.filter((conversation) => {
    const otherName = conversation.buyerUid === userId ? conversation.sellerName : conversation.buyerName;
    const unread = Number(conversation.unreadCountByUid?.[userId || ''] || 0) > 0;
    const q = searchQuery.trim().toLowerCase();
    const matches = !q || otherName.toLowerCase().includes(q)
      || conversation.productTitle.toLowerCase().includes(q)
      || conversation.lastMessage.toLowerCase().includes(q);
    return matches && (filter === 'all' || unread);
  });

  if (!userId) {
    return (
      <div className="px-4 py-16 text-center">
        <MessageSquare className="w-12 h-12 mx-auto mb-3 text-slate-300" />
        <h2 className="text-lg font-extrabold text-slate-900">Sign in to view messages</h2>
        <p className="text-sm text-slate-500 mt-2">Your buyer and seller conversations will be saved to your Dias account.</p>
      </div>
    );
  }

  if (activeConv) {
    const isBuyer = activeConv.buyerUid === userId;
    const otherName = isBuyer ? activeConv.sellerName : activeConv.buyerName;
    const otherPhoto = isBuyer ? activeConv.sellerPhoto : '';
    const productPrice = '₦ ' + Number(activeConv.productPrice || 0).toLocaleString();

    return (
      <div className="flex flex-col h-[calc(100dvh-250px)] min-h-[420px] bg-[#FAF8F5]">
        <div className="bg-white px-3 py-3 flex items-center justify-between border-b border-slate-200">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={closeConversation} className="p-1.5 -ml-1 text-[#FF6600] rounded-full hover:bg-orange-50 cursor-pointer" aria-label="Back to inbox">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div
              className={'flex items-center gap-3 min-w-0 ' + (onViewProfile ? 'cursor-pointer' : '')}
              onClick={() => onViewProfile?.(isBuyer ? activeConv.sellerUid : activeConv.buyerUid)}
            >
              <img src={otherPhoto || 'https://placehold.co/100x100?text=D'} alt="" className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" />
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1">
                  <span className="truncate">{otherName || 'Dias member'}</span>
                  <ShieldCheck className="w-4 h-4 text-[#FF6600] shrink-0" />
                </h4>
                <p className="text-[11px] text-slate-500">Dias messages</p>
              </div>
            </div>
          </div>
        </div>

        <button type="button" onClick={() => openProduct(activeConv)} className="w-full text-left bg-orange-50 px-3 py-2.5 border-b border-orange-200 flex items-center gap-3 hover:bg-orange-100/70 transition-colors cursor-pointer">
          <img src={activeConv.productImage || 'https://placehold.co/100x100?text=Item'} alt="" className="w-11 h-11 rounded-xl object-cover border border-orange-200 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">{activeConv.productTitle}</p>
            <p className="text-xs font-extrabold text-[#FF6600]">{productPrice}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-orange-400 shrink-0" />
        </button>

        <div className="flex-1 p-3.5 overflow-y-auto space-y-3">
          {messages.length === 0 && (
            <div className="text-center text-xs text-slate-400 py-10">Start the conversation. Your messages are private to the buyer and seller.</div>
          )}
          {messages.map((message) => {
            const own = message.senderUid === userId;
            return (
              <div key={message.id} className={'flex flex-col ' + (own ? 'items-end' : 'items-start')}>
                <div className={'max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed shadow-sm ' + (own ? 'bg-[#FF6600] text-white rounded-br-md' : 'bg-white text-slate-900 border border-slate-200 rounded-bl-md')}>
                  <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  <div className={'flex items-center justify-end gap-1 mt-1 text-[10px] ' + (own ? 'text-orange-100' : 'text-slate-400')}>
                    <span>{displayTime(message.createdAt)}</span>
                    {own && <CheckCheck className="w-3.5 h-3.5 text-white" />}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={threadEndRef} />
        </div>

        {error && <p className="px-3 py-2 text-xs text-red-600 bg-red-50">{error}</p>}
        <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            placeholder="Type a message..."
            maxLength={4000}
            className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
            required
          />
          <button type="submit" disabled={sending || !inputText.trim()} className="w-11 h-11 bg-[#FF6600] hover:bg-[#E05A00] disabled:opacity-50 text-white rounded-2xl flex items-center justify-center transition-colors cursor-pointer shadow-md shadow-orange-500/30 active:scale-95" aria-label="Send message">
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4 pb-6 space-y-3.5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Messages</h2>
        <span className="text-xs bg-orange-100 text-[#FF6600] font-bold px-2.5 py-1 rounded-full">{conversations.length} Active</span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input type="text" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search conversations..." className="w-full pl-10 pr-10 py-3 bg-white border border-slate-200 rounded-2xl text-sm text-slate-900 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FF6600]" />
        {searchQuery && <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer" aria-label="Clear search"><X className="w-4 h-4" /></button>}
      </div>

      <div className="flex items-center gap-2">
        {(['all', 'unread'] as InboxFilter[]).map((value) => {
          const active = filter === value;
          return (
            <button key={value} onClick={() => setFilter(value)} className={'px-4 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ' + (active ? 'bg-[#FF6600] text-white shadow-sm shadow-orange-500/30' : 'bg-white text-slate-600 border border-slate-200 hover:border-orange-300')}>
              {value === 'all' ? 'All' : 'Unread' + (totalUnread > 0 ? ' (' + totalUnread + ')' : '')}
            </button>
          );
        })}
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-xl p-3">{error}</p>}
      <div className="space-y-3">
        {filteredConversations.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">{filter === 'unread' ? "You're all caught up" : 'No conversations yet'}</p>
            <p className="text-xs text-slate-500 mt-1">Open a product listing and choose Message Seller to start a conversation.</p>
          </div>
        ) : filteredConversations.map((conversation) => {
          const isBuyer = conversation.buyerUid === userId;
          const otherName = isBuyer ? conversation.sellerName : conversation.buyerName;
          const unread = Number(conversation.unreadCountByUid?.[userId] || 0);
          return (
            <button key={conversation.id} type="button" onClick={() => setActiveConvId(conversation.id)} className="w-full text-left px-4 py-4 bg-white rounded-[22px] border border-slate-200/90 shadow-[0_2px_8px_rgba(15,23,42,0.05)] hover:border-orange-300 hover:shadow-[0_4px_14px_rgba(255,102,0,0.12)] active:scale-[0.99] transition-all flex items-center gap-4 cursor-pointer">
              <div className="relative shrink-0">
                <img src={(isBuyer ? conversation.sellerPhoto : '') || 'https://placehold.co/100x100?text=D'} alt="" className="w-[68px] h-[68px] rounded-full object-cover border border-slate-200" />
                {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[26px] h-[26px] px-1 bg-[#FF6600] text-white text-xs font-bold rounded-full flex items-center justify-center border-2 border-white shadow-sm">{unread}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-slate-900 truncate flex items-center gap-1.5 min-w-0"><span className="truncate">{otherName || 'Dias member'}</span></h4>
                  <span className={'text-[13px] shrink-0 ' + (unread ? 'text-[#FF6600] font-semibold' : 'text-slate-400')}>{displayTime(conversation.updatedAt)}</span>
                </div>
                <p className="text-[15px] font-semibold text-[#FF6600] truncate mt-0.5">{conversation.productTitle}</p>
                <p className={'text-sm truncate mt-0.5 ' + (unread ? 'text-slate-800 font-medium' : 'text-slate-500')}>{conversation.lastMessage || 'Conversation started — send a message'}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

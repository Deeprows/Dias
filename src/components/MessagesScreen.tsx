import React, { useState } from 'react';
import { Search, Send, CheckCheck, ShieldCheck, ArrowLeft, Phone, MoreVertical, MessageSquare } from 'lucide-react';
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
  productTitle: string;
  productPrice: string;
  productImage: string;
  messages: Message[];
}

interface MessagesScreenProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

export const MessagesScreen: React.FC<MessagesScreenProps> = ({ products, onSelectProduct }) => {
  const [conversations, setConversations] = useState<Conversation[]>([
    {
      id: 'conv-1',
      storeName: 'Ikeja Certified Wheels',
      storeLogo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120',
      lastMessage: 'Yes, the Mercedes G-Class is available for inspection at our Ikeja Hub.',
      time: '10:42 AM',
      unreadCount: 1,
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
      storeLogo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120',
      lastMessage: 'We can ship the velvet sofa to your London address via air freight in 4 days.',
      time: 'Yesterday',
      unreadCount: 0,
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

  const activeConv = conversations.find(c => c.id === activeConvId);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConvId) return;

    const newMsg: Message = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: inputText.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setConversations(prev => prev.map(conv => {
      if (conv.id === activeConvId) {
        return {
          ...conv,
          lastMessage: newMsg.text,
          time: 'Just now',
          messages: [...conv.messages, newMsg],
        };
      }
      return conv;
    }));

    setInputText('');

    // Simulate seller automatic reply
    setTimeout(() => {
      const replyMsg: Message = {
        id: 'reply-' + Date.now(),
        sender: 'seller',
        text: 'Thank you for your message! Our team will get back to you shortly with more details.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setConversations(prev => prev.map(conv => {
        if (conv.id === activeConvId) {
          return {
            ...conv,
            lastMessage: replyMsg.text,
            time: 'Just now',
            messages: [...conv.messages, replyMsg],
          };
        }
        return conv;
      }));
    }, 2500);
  };

  const filteredConversations = conversations.filter(c => 
    c.storeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.productTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (activeConv) {
    return (
      <div className="flex flex-col h-[calc(100vh-100px)] bg-[#FAF8F5]">
        {/* Active Chat Header */}
        <div className="bg-white px-3 py-2.5 flex items-center justify-between border-b border-slate-200 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveConvId(null)}
              className="p-1 text-[#FF6600] font-bold cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <img src={activeConv.storeLogo} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-200" />
            <div>
              <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1">
                <span>{activeConv.storeName}</span>
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF6600]" />
              </h4>
              <p className="text-[10px] text-emerald-600 font-medium">Online · Verified Seller</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-slate-600">
            <a href="tel:+2348029183340" className="p-1.5 hover:bg-slate-100 rounded-full">
              <Phone className="w-4 h-4 text-[#FF6600]" />
            </a>
            <button className="p-1.5 hover:bg-slate-100 rounded-full">
              <MoreVertical className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Product Reference Banner */}
        <div className="bg-orange-50 px-3 py-2 border-b border-orange-200 flex items-center gap-2.5">
          <img src={activeConv.productImage} alt="" className="w-10 h-10 rounded-lg object-cover border border-orange-200" />
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold text-slate-900 truncate">{activeConv.productTitle}</p>
            <p className="text-[11px] font-extrabold text-[#FF6600]">{activeConv.productPrice}</p>
          </div>
        </div>

        {/* Messages Thread */}
        <div className="flex-1 p-3 overflow-y-auto space-y-3">
          {activeConv.messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                msg.sender === 'user'
                  ? 'bg-[#FF6600] text-white rounded-br-xs'
                  : 'bg-white text-slate-900 border border-slate-200 rounded-bl-xs'
              }`}>
                <p>{msg.text}</p>
                <div className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                  msg.sender === 'user' ? 'text-orange-200' : 'text-slate-400'
                }`}>
                  <span>{msg.timestamp}</span>
                  {msg.sender === 'user' && <CheckCheck className="w-3 h-3 text-white" />}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type a message to seller..."
            className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
            required
          />
          <button
            type="submit"
            className="w-10 h-10 bg-[#FF6600] hover:bg-[#E05A00] text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer shadow-md"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900">Messages & Chats</h2>
        <span className="text-xs bg-orange-100 text-[#FF6600] font-bold px-2 py-0.5 rounded-full">
          {conversations.length} Active
        </span>
      </div>

      {/* Search Conversations */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search conversations..."
          className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF6600]"
        />
      </div>

      {/* Conversations List */}
      <div className="space-y-2">
        {filteredConversations.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <MessageSquare className="w-12 h-12 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No conversations found</p>
            <p className="text-xs text-slate-500 mt-1">Chat with sellers from any product listing page.</p>
          </div>
        ) : (
          filteredConversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setActiveConvId(conv.id)}
              className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs hover:border-orange-300 transition-all flex items-center gap-3 cursor-pointer relative"
            >
              <div className="relative">
                <img src={conv.storeLogo} alt="" className="w-12 h-12 rounded-full object-cover border border-slate-200" />
                {conv.unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#FF6600] text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {conv.unreadCount}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <h4 className="text-xs font-bold text-slate-900 truncate flex items-center gap-1">
                    <span>{conv.storeName}</span>
                    <ShieldCheck className="w-3 h-3 text-[#FF6600]" />
                  </h4>
                  <span className="text-[10px] text-slate-400">{conv.time}</span>
                </div>
                <p className="text-[11px] font-semibold text-[#FF6600] truncate">{conv.productTitle}</p>
                <p className="text-[11px] text-slate-600 truncate mt-0.5">{conv.lastMessage}</p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

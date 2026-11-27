import React from 'react';
import { X, Bell, ShieldCheck, ShoppingBag, CheckCheck } from 'lucide-react';
import { AppNotification } from '../types';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  onMarkAllAsRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div 
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#0A3D2E]" />
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Activity & Verification Updates
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3 rounded-xl border text-xs transition-colors ${
                n.read ? 'bg-white border-slate-200/80' : 'bg-emerald-50/60 border-emerald-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#0A3D2E] text-white flex items-center justify-center shrink-0 mt-0.5">
                  {n.type === 'verification' ? (
                    <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                  ) : (
                    <ShoppingBag className="w-4 h-4 text-emerald-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <h4 className="font-bold text-slate-900 truncate">{n.title}</h4>
                    <span className="text-[10px] text-slate-400 shrink-0">{n.timestamp}</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed text-[11px]">{n.message}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-slate-100 bg-[#FAF8F5] flex justify-end">
          <button
            onClick={onMarkAllAsRead}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#0A3D2E] hover:underline cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark all as read</span>
          </button>
        </div>
      </div>
    </div>
  );
};

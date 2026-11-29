import React from 'react';
import { BellRing, ShieldCheck, X } from 'lucide-react';

interface PushPermissionModalProps {
  isOpen: boolean;
  onAllow: () => void;
  onDismiss: () => void;
}

export const PushPermissionModal: React.FC<PushPermissionModalProps> = ({
  isOpen,
  onAllow,
  onDismiss,
}) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in cursor-pointer"
      onClick={onDismiss}
    >
      <div 
        className="w-full max-w-sm bg-slate-900 text-white rounded-3xl p-6 shadow-2xl border border-orange-500/40 space-y-5 text-center relative overflow-hidden cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-[#FF6600]/20 rounded-full blur-2xl pointer-events-none" />

        <button
          onClick={onDismiss}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="w-16 h-16 rounded-2xl bg-[#FF6600]/20 text-[#FF6600] border border-[#FF6600]/30 flex items-center justify-center mx-auto shadow-lg animate-bounce">
          <BellRing className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h3 className="text-base font-extrabold tracking-tight">
            Enable Push Notifications?
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Get instant push alerts for price drops on your saved ads, secure Escrow Hub inspection releases, and real-time buyer messages.
          </p>
        </div>

        <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/80 text-[11px] text-slate-300 flex items-center gap-2.5 text-left">
          <ShieldCheck className="w-5 h-5 text-[#FF6600] shrink-0" />
          <span>Verified security: You can manage or disable notifications anytime in your settings.</span>
        </div>

        <div className="space-y-2 pt-1">
          <button
            onClick={onAllow}
            className="w-full py-3 bg-[#FF6600] hover:bg-[#E05A00] active:scale-98 text-white font-extrabold text-xs rounded-xl shadow-lg transition-all cursor-pointer"
          >
            Allow Push Notifications
          </button>

          <button
            onClick={onDismiss}
            className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
};

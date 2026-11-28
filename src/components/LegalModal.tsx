import React from 'react';
import { X, ShieldCheck, FileText, Lock, Building2 } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  type: 'terms' | 'privacy' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  type,
  onClose,
}) => {
  if (!isOpen || !type) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#0A3D2E] text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#D4AF37] text-slate-950 flex items-center justify-center font-bold">
              {type === 'terms' ? <FileText className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-bold">
                {type === 'terms' ? 'Diaspora Mall - Terms of Service' : 'Diaspora Mall - Privacy & Data Protection Policy'}
              </h3>
              <p className="text-[11px] text-emerald-200">Last updated: November 2026</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700 leading-relaxed">
          {type === 'terms' ? (
            <>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 font-medium">
                Welcome to Diaspora Mall. By accessing our cross-border marketplace and inspection hubs, you agree to abide by our platform guidelines and secure escrow trade policies.
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-sm">1. Acceptance of Terms</h4>
                <p>
                  Diaspora Mall International operates a regulated digital classifieds and e-commerce platform connecting African diaspora communities worldwide with verified merchants, artisans, and physical Inspection Hubs in Lagos, Accra, Nairobi, London, and Atlanta.
                </p>

                <h4 className="font-bold text-slate-900 text-sm">2. Escrow & Hub Inspection Protection</h4>
                <p>
                  To eliminate fraud in cross-border trade, all buyer payments are securely held in Diaspora Mall Hub Escrow. Funds are only released to the seller after the buyer or our designated Hub inspector confirms item inspection and authenticity.
                </p>

                <h4 className="font-bold text-slate-900 text-sm">3. 5% Seller Commission & Fees</h4>
                <p>
                  Registered merchants and sellers agree that Diaspora Mall charges a 5% platform service fee on successful transactions processed through the secure escrow checkout system.
                </p>

                <h4 className="font-bold text-slate-900 text-sm">4. Prohibited Items & Conduct</h4>
                <p>
                  Counterfeit goods, illegal substances, fraudulent listings, and off-platform cash transfers without hub escrow protection are strictly prohibited and will result in permanent account termination and legal reporting.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-blue-900 font-medium flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-700 shrink-0" />
                <span>We take your data security and privacy seriously. All personal identification documents are encrypted with 256-bit SSL technology.</span>
              </div>

              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-sm">1. Information We Collect</h4>
                <p>
                  We collect user account details (Gmail SSO, full legal name, phone number) and identity verification documents (NIN, International Passport) exclusively to authenticate sellers and protect buyers from fraud.
                </p>

                <h4 className="font-bold text-slate-900 text-sm">2. Data Security & Encryption</h4>
                <p>
                  Physical addresses, GPS coordinates, and ID scans are stored behind CloudFlare-secured encrypted vaults and are strictly hidden from public view. Only verified inspection hub officers access data required for delivery and escrow verification.
                </p>

                <h4 className="font-bold text-slate-900 text-sm">3. Cookies & Local Storage</h4>
                <p>
                  We use secure browser local storage to save your language preference (English, French, Swahili, Arabic), currency selection, and recent search history to ensure a native Android app-like experience.
                </p>

                <h4 className="font-bold text-slate-900 text-sm">4. Contact & Data Rights</h4>
                <p>
                  You have the right to request a complete export or deletion of your personal account data by contacting our compliance desk at privacy@diasporamall.int.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-[#0A3D2E] hover:bg-[#104C3B] text-white font-bold text-xs rounded-xl shadow-md transition-colors cursor-pointer"
          >
            I Understand & Close
          </button>
        </div>
      </div>
    </div>
  );
};

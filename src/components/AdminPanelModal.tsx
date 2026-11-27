import React from 'react';
import { X, ShieldCheck, CheckCircle2, XCircle, Clock, AlertCircle } from 'lucide-react';
import { Product } from '../types';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onApproveProduct: (productId: string) => void;
  onRejectProduct: (productId: string) => void;
  isAdmin: boolean;
  onToggleAdmin: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  products,
  onApproveProduct,
  onRejectProduct,
  isAdmin,
  onToggleAdmin,
}) => {
  if (!isOpen) return null;

  const pendingProducts = products.filter(p => p.status === 'pending');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-500/20 border border-orange-400/40 flex items-center justify-center text-[#FF6600]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Admin Moderation Dashboard</h3>
              <p className="text-[11px] text-slate-400">Review pending user ads before going live</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Admin Role Status Bar */}
          <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${isAdmin ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
              <div>
                <p className="font-bold text-slate-900">Admin Role: {isAdmin ? 'Active (Verified Admin)' : 'Standard User'}</p>
                <p className="text-[10px] text-slate-500">Switch role to test admin moderation queue.</p>
              </div>
            </div>
            <button
              onClick={onToggleAdmin}
              className={`px-3 py-1.5 rounded-lg font-bold text-xs cursor-pointer transition-colors ${
                isAdmin ? 'bg-slate-800 text-white hover:bg-slate-900' : 'bg-[#FF6600] text-white hover:bg-[#E05A00]'
              }`}
            >
              {isAdmin ? 'Switch to User' : 'Enable Admin Mode'}
            </button>
          </div>

          {!isAdmin ? (
            <div className="py-12 text-center space-y-2">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <h4 className="font-bold text-slate-900 text-sm">Admin Access Required</h4>
              <p className="text-slate-500 text-xs max-w-xs mx-auto">
                You are currently viewing as a standard user. Click "Enable Admin Mode" above to test the admin moderation workflow.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>Pending Ads Review Queue ({pendingProducts.length})</span>
                </h4>
                <span className="text-[10px] text-slate-500 bg-amber-50 text-amber-800 px-2 py-0.5 rounded-full font-semibold">
                  Action Required
                </span>
              </div>

              {pendingProducts.length === 0 ? (
                <div className="py-12 text-center text-slate-400 space-y-1">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-1" />
                  <p className="font-bold text-slate-800">All caught up!</p>
                  <p className="text-[11px] text-slate-500">No pending ads waiting for moderation review.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingProducts.map((prod) => (
                    <div key={prod.id} className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-3">
                      <div className="flex items-start gap-3">
                        <img src={prod.images[0]} alt="" className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <h5 className="font-bold text-slate-900 truncate">{prod.title}</h5>
                          <p className="text-[#FF6600] font-extrabold mt-0.5">{prod.priceFormatted || `₦ ${prod.price.toLocaleString()}`}</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Seller: {prod.seller.storeName} · {prod.location.city}</p>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-600 line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        {prod.description}
                      </p>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => onApproveProduct(prod.id)}
                          className="py-2 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Approve (Go Live)</span>
                        </button>
                        <button
                          onClick={() => onRejectProduct(prod.id)}
                          className="py-2 bg-red-100 hover:bg-red-200 text-red-700 font-bold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>Reject Ad</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

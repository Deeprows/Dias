import React, { useState } from 'react';
import { 
  X, 
  Rocket, 
  CheckCircle2, 
  ShieldCheck, 
  Flame, 
  Crown, 
  Sparkles, 
  CreditCard, 
  Building2, 
  Zap, 
  Info,
  Clock,
  ArrowRight
} from 'lucide-react';
import { Product, PromotionPackage, SellerSubscription } from '../types';

interface PromoteListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  packages: PromotionPackage[];
  subscription: SellerSubscription;
  onActivatePromotion: (
    product: Product, 
    pkg: PromotionPackage, 
    paymentMethod: 'subscription_credit' | 'card' | 'bank_transfer'
  ) => void;
}

export const PromoteListingModal: React.FC<PromoteListingModalProps> = ({
  isOpen,
  onClose,
  product,
  packages,
  subscription,
  onActivatePromotion,
}) => {
  const [selectedPkgId, setSelectedPkgId] = useState<string>(packages[1]?.id || packages[0]?.id || 'promo-top-7d');
  const [paymentMethod, setPaymentMethod] = useState<'subscription_credit' | 'card' | 'bank_transfer'>(
    subscription.boostsRemaining > 0 ? 'subscription_credit' : 'card'
  );
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successReceipt, setSuccessReceipt] = useState<{
    invoiceNumber: string;
    pkgTitle: string;
    expiresAt: string;
    amountPaid: number;
  } | null>(null);

  if (!isOpen || !product) return null;

  const selectedPkg = packages.find(p => p.id === selectedPkgId) || packages[0];
  const canUseCredit = subscription.boostsRemaining > 0;

  const handleCheckout = () => {
    setIsProcessing(true);
    
    // Simulate server-side verification and idempotent invoice creation
    setTimeout(() => {
      const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;
      const expiryDate = new Date(Date.now() + selectedPkg.durationDays * 86400000).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });

      onActivatePromotion(product, selectedPkg, paymentMethod);

      setSuccessReceipt({
        invoiceNumber,
        pkgTitle: selectedPkg.title,
        expiresAt: expiryDate,
        amountPaid: paymentMethod === 'subscription_credit' ? 0 : selectedPkg.price,
      });

      setIsProcessing(false);
    }, 1200);
  };

  const handleDone = () => {
    setSuccessReceipt(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-orange-600 via-[#FF6600] to-amber-600 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-xs">
              <Rocket className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-base font-bold">Promote Your Ad</h3>
              <p className="text-[11px] text-orange-100">Maximize buyer reach & conversion across Diaspora Mall</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {successReceipt ? (
            /* Success Receipt State */
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div>
                <h4 className="text-base font-extrabold text-slate-900">Promotion Activated!</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Your ad has been upgraded to <strong className="text-slate-800">{successReceipt.pkgTitle}</strong> and will be prioritized across search & feeds until {successReceipt.expiresAt}.
                </p>
              </div>

              {/* Receipt Box */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-w-md mx-auto text-left space-y-2">
                <div className="flex justify-between text-slate-600">
                  <span>Product:</span>
                  <span className="font-semibold text-slate-800 truncate max-w-[200px]">{product.title}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Invoice Number:</span>
                  <span className="font-mono font-bold text-slate-800">{successReceipt.invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Method:</span>
                  <span className="font-medium capitalize text-slate-800">{paymentMethod.replace('_', ' ')}</span>
                </div>
                <div className="flex justify-between text-slate-600 border-t border-slate-200 pt-2 font-bold">
                  <span>Amount Paid:</span>
                  <span className="text-emerald-700">
                    {successReceipt.amountPaid === 0 ? 'FREE (1 Boost Credit Used)' : `₦ ${successReceipt.amountPaid.toLocaleString()}`}
                  </span>
                </div>
              </div>

              <button
                onClick={handleDone}
                className="w-full max-w-md py-3 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-md"
              >
                Back to My Listings
              </button>
            </div>
          ) : (
            <>
              {/* Product Preview Card */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-3">
                <img
                  src={product.images[0]}
                  alt={product.title}
                  className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold text-orange-800 bg-orange-100 px-2 py-0.5 rounded-full inline-block mb-1">
                    Selected Ad
                  </span>
                  <h4 className="font-bold text-slate-900 truncate text-xs">{product.title}</h4>
                  <p className="text-[#FF6600] font-extrabold text-xs">
                    {product.priceFormatted || `₦ ${product.price.toLocaleString()}`}
                  </p>
                </div>
              </div>

              {/* Package Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-900">Select Promotion Package:</label>
                  <span className="text-[10px] text-slate-500">All prices inclusive of VAT</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {packages.map((pkg) => {
                    const isSelected = selectedPkgId === pkg.id;
                    return (
                      <div
                        key={pkg.id}
                        onClick={() => setSelectedPkgId(pkg.id)}
                        className={`p-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'border-[#FF6600] bg-orange-50/70 shadow-xs ring-1 ring-[#FF6600]'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-slate-900 text-xs">{pkg.title}</span>
                            {pkg.type === 'boosted' && <Flame className="w-4 h-4 text-orange-500" />}
                            {pkg.type === 'top_placement' && <Zap className="w-4 h-4 text-amber-500" />}
                            {pkg.type === 'featured' && <Sparkles className="w-4 h-4 text-purple-500" />}
                            {pkg.type === 'homepage' && <Crown className="w-4 h-4 text-yellow-500" />}
                          </div>
                          <p className="text-[10px] text-slate-500">{pkg.description}</p>
                        </div>

                        <div className="mt-3 pt-2 border-t border-slate-100 flex items-baseline justify-between">
                          <span className="text-[11px] text-slate-400 font-medium">Duration: {pkg.durationDays}d</span>
                          <span className="text-sm font-extrabold text-[#FF6600]">
                            ₦ {pkg.price.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Benefits of Selected Package */}
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 space-y-1.5">
                <p className="font-bold text-amber-900 text-[11px] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Included with {selectedPkg.title}:</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px] text-amber-800">
                  {selectedPkg.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-amber-700 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2">
                <label className="font-bold text-slate-900">Choose Payment Method:</label>

                <div className="space-y-2">
                  {/* Subscription Boost Credit */}
                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      paymentMethod === 'subscription_credit'
                        ? 'border-[#FF6600] bg-orange-50/60 ring-1 ring-[#FF6600]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    } ${!canUseCredit ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        disabled={!canUseCredit}
                        checked={paymentMethod === 'subscription_credit'}
                        onChange={() => setPaymentMethod('subscription_credit')}
                        className="text-[#FF6600] focus:ring-[#FF6600]"
                      />
                      <div>
                        <p className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          <span>Use Subscription Boost Credit</span>
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {canUseCredit 
                            ? `You have ${subscription.boostsRemaining} free boosts remaining in your ${subscription.name}` 
                            : '0 boost credits left in current plan. Upgrade plan or pay via card.'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700">FREE</span>
                  </label>

                  {/* Card Gateway */}
                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#FF6600] bg-orange-50/60 ring-1 ring-[#FF6600]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'card'}
                        onChange={() => setPaymentMethod('card')}
                        className="text-[#FF6600] focus:ring-[#FF6600]"
                      />
                      <div>
                        <p className="font-bold text-slate-900 flex items-center gap-1.5">
                          <CreditCard className="w-3.5 h-3.5 text-blue-600" />
                          <span>Debit / Credit Card (Instant Verification)</span>
                        </p>
                        <p className="text-[10px] text-slate-500">Visa, Mastercard, Verve · 256-bit encrypted checkout</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800">₦ {selectedPkg.price.toLocaleString()}</span>
                  </label>

                  {/* Bank Transfer / USSD */}
                  <label
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                      paymentMethod === 'bank_transfer'
                        ? 'border-[#FF6600] bg-orange-50/60 ring-1 ring-[#FF6600]'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'bank_transfer'}
                        onChange={() => setPaymentMethod('bank_transfer')}
                        className="text-[#FF6600] focus:ring-[#FF6600]"
                      />
                      <div>
                        <p className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Bank Transfer / Virtual Account</span>
                        </p>
                        <p className="text-[10px] text-slate-500">Instant dedicated dynamic account confirmation</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800">₦ {selectedPkg.price.toLocaleString()}</span>
                  </label>
                </div>
              </div>

              {/* Transparent Disclaimer per Marketplace Fairness */}
              <div className="p-2.5 bg-slate-100 rounded-xl border border-slate-200 flex items-start gap-2 text-[10px] text-slate-600">
                <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                <p>
                  <strong>Marketplace Fairness Policy:</strong> Paid promotion maximizes ad visibility in category listings, search recommendations, and feeds. It does not falsely guarantee buyers, calls, or specific view counts.
                </p>
              </div>

              {/* Submit CTA */}
              <button
                onClick={handleCheckout}
                disabled={isProcessing}
                className="w-full py-3 bg-[#FF6600] hover:bg-[#E05A00] disabled:bg-slate-300 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-[0.99]"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Verifying & Activating Promotion...</span>
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4" />
                    <span>
                      {paymentMethod === 'subscription_credit'
                        ? 'Activate Promotion (Use 1 Boost Credit)'
                        : `Pay ₦ ${selectedPkg.price.toLocaleString()} & Activate Promotion`}
                    </span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

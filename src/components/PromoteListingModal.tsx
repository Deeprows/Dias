import React, { useEffect, useState } from 'react';
import { getPublicPaymentDetails, submitManualPaymentRequest, type PublicPaymentDetails } from '../lib/marketplace';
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
  userId: string | null;
  onActivatePromotion: (
    product: Product, 
    pkg: PromotionPackage, 
    paymentMethod: 'subscription_credit' | 'bank_transfer'
  ) => void | Promise<void>;
}

export const PromoteListingModal: React.FC<PromoteListingModalProps> = ({
  isOpen,
  onClose,
  product,
  packages,
  subscription,
  userId,
  onActivatePromotion,
}) => {
  const [selectedPkgId, setSelectedPkgId] = useState<string>(packages[1]?.id || packages[0]?.id || 'promo-top-7d');
  const [paymentMethod, setPaymentMethod] = useState<'subscription_credit' | 'bank_transfer'>(subscription.boostsRemaining > 0 ? 'subscription_credit' : 'bank_transfer');
  const [senderName, setSenderName] = useState('');
  const [transferDate, setTransferDate] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [paymentDetails, setPaymentDetails] = useState<PublicPaymentDetails | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successReceipt, setSuccessReceipt] = useState<{
    invoiceNumber: string;
    pkgTitle: string;
    expiresAt: string;
    amountPaid: number;
    pending: boolean;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    getPublicPaymentDetails().then(setPaymentDetails).catch((error) => {
      console.error('Unable to load Dias bank details:', error);
      setPaymentDetails(null);
    });
  }, [isOpen]);

  if (!isOpen || !product) return null;

  const selectedPkg = packages.find(p => p.id === selectedPkgId) || packages[0];
  const canUseCredit = subscription.boostsRemaining > 0;

  const handleCheckout = async () => {
    if (paymentMethod === 'subscription_credit') {
      setIsProcessing(true);
      try {
        await onActivatePromotion(product, selectedPkg, 'subscription_credit');
        setSuccessReceipt({ invoiceNumber: 'CREDIT-' + Date.now().toString().slice(-8), pkgTitle: selectedPkg.title, expiresAt: new Date(Date.now() + selectedPkg.durationDays * 86400000).toLocaleDateString(), amountPaid: 0, pending: false });
      } catch (error) {
        window.alert(error instanceof Error ? error.message : 'The boost credit could not be used.');
      } finally {
        setIsProcessing(false);
      }
      return;
    }
    if (!userId) { window.alert('Please sign in before submitting a bank-transfer payment.'); return; }
    if (!paymentDetails?.accountNumber || !paymentDetails.accountName || !paymentDetails.bankName) { window.alert('Dias bank-transfer details have not been configured yet. Please contact support.'); return; }
    if (!senderName.trim() || !transferDate || !transferReference.trim()) { window.alert('Enter the sender name, transfer date and bank transfer reference.'); return; }
    setIsProcessing(true);
    try {
      const invoiceNumber = 'DIAS-' + Date.now().toString().slice(-8);
      await submitManualPaymentRequest({ userId, purpose: 'listing_promotion', amount: selectedPkg.price, currency: 'NGN', reference: transferReference.trim(), packageId: selectedPkg.id, packageName: selectedPkg.title, listingId: product.id, senderName: senderName.trim(), transferDate, receiptUrl: receiptUrl.trim() || undefined });
      setSuccessReceipt({ invoiceNumber, pkgTitle: selectedPkg.title, expiresAt: 'after administrator confirmation', amountPaid: selectedPkg.price, pending: true });
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Your payment confirmation request could not be submitted.');
    } finally {
      setIsProcessing(false);
    }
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
                <h4 className="text-base font-extrabold text-slate-900">{successReceipt.pending ? "Payment Submitted — Awaiting Review" : "Promotion Activated!"}</h4>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  {successReceipt.pending ? <>Your transfer details for <strong className="text-slate-800">{successReceipt.pkgTitle}</strong> have been sent to Dias. The promotion will only activate after an administrator verifies the payment.</> : <>Your ad has been upgraded to <strong className="text-slate-800">{successReceipt.pkgTitle}</strong> and will be prioritized across search & feeds until {successReceipt.expiresAt}.</>}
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
                            : '0 boost credits left in current plan. Use manual bank transfer.'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-700">FREE</span>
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
                          <span>Manual Bank Transfer</span>
                        </p>
                        <p className="text-[10px] text-slate-500">Your payment is checked by a Dias administrator before activation.</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-slate-800">₦ {selectedPkg.price.toLocaleString()}</span>
                  </label>
                </div>
                {paymentMethod === 'bank_transfer' && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="rounded-lg border border-orange-200 bg-orange-50 p-3">
                      <p className="text-[11px] font-extrabold text-slate-900">Dias bank account</p>
                      {paymentDetails ? <div className="mt-1 space-y-1 text-xs text-slate-700"><p><strong>Bank:</strong> {paymentDetails.bankName}</p><p><strong>Account name:</strong> {paymentDetails.accountName}</p><p><strong>Account number:</strong> <span className="font-mono font-bold">{paymentDetails.accountNumber}</span></p>{paymentDetails.instructions && <p className="pt-1 text-[10px]">{paymentDetails.instructions}</p>}</div> : <p className="mt-1 text-[10px] text-amber-800">Bank details are not configured yet. Dias admin must add the business account in Firebase before payments can be submitted.</p>}
                    </div>
                    <div><label className="mb-1 block text-[11px] font-bold text-slate-700">Account name used for transfer</label><input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Name shown on the bank transfer" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><div><label className="mb-1 block text-[11px] font-bold text-slate-700">Transfer date</label><input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div><div><label className="mb-1 block text-[11px] font-bold text-slate-700">Bank transfer reference</label><input value={transferReference} onChange={(e) => setTransferReference(e.target.value)} placeholder="Transaction reference" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div></div>
                    <div><label className="mb-1 block text-[11px] font-bold text-slate-700">Receipt image URL (optional)</label><input value={receiptUrl} onChange={(e) => setReceiptUrl(e.target.value)} placeholder="Paste a receipt link if available" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div>
                    <p className="text-[10px] text-slate-500">Submitting these details does not activate the promotion. Dias will verify the transfer first.</p>
                  </div>
                )}
                <p className="text-[10px] text-slate-500">Paystack payments: <strong className="text-slate-700">Coming Soon</strong></p>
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
                disabled={isProcessing || (paymentMethod === 'bank_transfer' && !paymentDetails?.accountNumber)}
                className="w-full py-3 bg-[#FF6600] hover:bg-[#E05A00] disabled:bg-slate-300 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md active:scale-[0.99]"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Submitting payment details...</span>
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4" />
                    <span>
                      {paymentMethod === 'subscription_credit'
                        ? 'Activate Promotion (Use 1 Boost Credit)'
                        : `Submit ₦ ${selectedPkg.price.toLocaleString()} Transfer for Review`}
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

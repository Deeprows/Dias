import React, { useEffect, useState } from 'react';
import { getPublicPaymentDetails, submitManualPaymentRequest, type PublicPaymentDetails } from '../lib/marketplace';
import { 
  X, 
  CheckCircle2, 
  Crown, 
  ShieldCheck, 
  Sparkles, 
  CreditCard, 
  Building2, 
  Zap, 
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { SellerPlanConfig, SellerSubscription } from '../types';

interface SellerPlansModalProps {
  isOpen: boolean;
  onClose: () => void;
  plans: SellerPlanConfig[];
  currentSubscription: SellerSubscription;
  userId: string | null;
  onSelectPlan: (plan: SellerPlanConfig, interval: 'monthly' | 'annual') => void;
}

export const SellerPlansModal: React.FC<SellerPlansModalProps> = ({
  isOpen,
  onClose,
  plans,
  currentSubscription,
  userId,
  onSelectPlan,
}) => {
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(currentSubscription.planId || 'plan-starter');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [senderName, setSenderName] = useState('');
  const [transferDate, setTransferDate] = useState('');
  const [transferReference, setTransferReference] = useState('');
  const [paymentDetails, setPaymentDetails] = useState<PublicPaymentDetails | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    getPublicPaymentDetails().then(setPaymentDetails).catch(() => setPaymentDetails(null));
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedPlan = plans.find((plan) => plan.id === selectedPlanId) || null;

  const handleUpgrade = async (plan: SellerPlanConfig) => {
    const price = billingInterval === 'monthly' ? plan.priceMonthly : plan.priceAnnual;
    if (price === 0) {
      onSelectPlan(plan, billingInterval);
      setSuccessMessage('Your Free plan selection has been updated.');
      return;
    }
    setSelectedPlanId(plan.id);
    setSuccessMessage(null);
  };

  const submitTransferForPlan = async () => {
    if (!userId) { window.alert('Please sign in before submitting a subscription payment.'); return; }
    if (!selectedPlan) return;
    if (!paymentDetails?.accountNumber || !paymentDetails.accountName || !paymentDetails.bankName) { window.alert('Dias bank-transfer details have not been configured yet. Please contact support.'); return; }
    if (!senderName.trim() || !transferDate || !transferReference.trim()) { window.alert('Enter the sender name, transfer date and bank transfer reference.'); return; }
    const price = billingInterval === 'monthly' ? selectedPlan.priceMonthly : selectedPlan.priceAnnual;
    setIsProcessing(true);
    try {
      await submitManualPaymentRequest({ userId, purpose: 'seller_subscription', amount: price, currency: 'NGN', reference: transferReference.trim(), packageId: selectedPlan.id, packageName: selectedPlan.name + ' (' + billingInterval + ')', senderName: senderName.trim(), transferDate });
      setSuccessMessage('Transfer details submitted. Your plan will activate only after Dias admin confirms the payment.');
      setSenderName(''); setTransferDate(''); setTransferReference('');
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Your payment request could not be submitted.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-orange-950 text-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-[#FF6600]">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">Seller Subscription Plans</h3>
              <p className="text-[11px] text-slate-300">Choose the right tier to scale your African diaspora trade</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Billing Interval Toggle */}
        <div className="px-6 pt-4 pb-2 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span>Current Plan: </span>
            <strong className="text-slate-900 uppercase font-extrabold">{currentSubscription.name}</strong>
            <span className="text-slate-400 mx-1.5">·</span>
            <span>{currentSubscription.boostsRemaining} Boosts Available</span>
          </div>

          <div className="flex items-center bg-slate-200 p-1 rounded-xl">
            <button
              onClick={() => setBillingInterval('monthly')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                billingInterval === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingInterval('annual')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                billingInterval === 'annual' ? 'bg-[#FF6600] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Annual</span>
              <span className="bg-yellow-300 text-slate-900 text-[9px] font-extrabold px-1.5 py-0.2 rounded-xs">
                Save 17%
              </span>
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-4">
          {successMessage && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* Plan Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map((plan) => {
              const isCurrent = currentSubscription.tier === plan.tier;
              const price = billingInterval === 'monthly' ? plan.priceMonthly : plan.priceAnnual;
              const intervalText = billingInterval === 'monthly' ? '/month' : '/year';

              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl border-2 p-4 flex flex-col justify-between transition-all relative ${
                    plan.isPopular
                      ? 'border-[#FF6600] bg-orange-50/20 shadow-md'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  {plan.isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#FF6600] text-white text-[10px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                      Most Popular
                    </div>
                  )}

                  <div>
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{plan.badge}</span>
                      {plan.tier === 'premium' && <Crown className="w-4 h-4 text-amber-500" />}
                      {plan.tier === 'business' && <Sparkles className="w-4 h-4 text-purple-500" />}
                      {plan.tier === 'starter' && <Zap className="w-4 h-4 text-orange-500" />}
                      {plan.tier === 'free' && <ShieldCheck className="w-4 h-4 text-slate-400" />}
                    </div>

                    <h4 className="text-sm font-extrabold text-slate-900 mt-1">{plan.name}</h4>

                    {/* Price */}
                    <div className="mt-2 flex items-baseline gap-1">
                      <span className="text-lg font-black text-slate-900">
                        {price === 0 ? 'FREE' : `₦ ${price.toLocaleString()}`}
                      </span>
                      {price > 0 && (
                        <span className="text-[11px] text-slate-500 font-medium">{intervalText}</span>
                      )}
                    </div>

                    {/* Limits summary */}
                    <div className="my-3 p-2 bg-slate-100 rounded-lg text-[10px] space-y-0.5 font-semibold text-slate-700">
                      <div>📦 Limit: {plan.listingLimit >= 999 ? 'Unlimited' : `${plan.listingLimit} Listings`}</div>
                      <div>🚀 Free Boosts: {plan.monthlyBoosts} / month</div>
                    </div>

                    {/* Feature list */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      {plan.features.map((feat, idx) => (
                        <div key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-600 leading-tight">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* CTA button */}
                  <div className="pt-4 mt-4 border-t border-slate-100">
                    {isCurrent ? (
                      <button
                        disabled
                        className="w-full py-2 bg-slate-100 text-slate-400 font-bold rounded-xl text-xs cursor-default"
                      >
                        Active Plan
                      </button>
                    ) : (
                      <button
                        onClick={() => handleUpgrade(plan)}
                        disabled={isProcessing}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 shadow-xs ${
                          plan.isPopular
                            ? 'bg-[#FF6600] hover:bg-[#E05A00] text-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                        }`}
                      >
                        <span>{plan.priceMonthly === 0 ? 'Downgrade to Free' : 'Upgrade Plan'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {selectedPlan && (billingInterval === 'monthly' ? selectedPlan.priceMonthly : selectedPlan.priceAnnual) > 0 && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2"><h4 className="font-bold text-slate-900">Manual bank transfer</h4><span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-extrabold text-amber-800">Admin confirmation required</span></div>
              <p className="text-xs text-slate-600">Pay for {selectedPlan.name}. Your subscription will remain unchanged until Dias verifies the transfer.</p>
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-xs text-slate-700">{paymentDetails ? <><p><strong>Bank:</strong> {paymentDetails.bankName}</p><p><strong>Account name:</strong> {paymentDetails.accountName}</p><p><strong>Account number:</strong> {paymentDetails.accountNumber}</p>{paymentDetails.instructions && <p>{paymentDetails.instructions}</p>}</> : <p className="text-amber-800">Dias bank account details have not been configured in Firebase yet.</p>}</div>
              <div><label className="mb-1 block text-xs font-bold text-slate-700">Account name used for transfer</label><input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Name shown on transfer" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2"><div><label className="mb-1 block text-xs font-bold text-slate-700">Transfer date</label><input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div><div><label className="mb-1 block text-xs font-bold text-slate-700">Transfer reference</label><input value={transferReference} onChange={(e) => setTransferReference(e.target.value)} placeholder="Bank transaction reference" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900" /></div></div>
              <div className="flex flex-wrap items-center justify-between gap-3"><span className="text-xs font-bold text-slate-800">Paystack <span className="rounded-full bg-slate-200 px-2 py-1 text-[10px] text-slate-600">Coming Soon</span></span><button onClick={submitTransferForPlan} disabled={isProcessing || !paymentDetails?.accountNumber} className="rounded-xl bg-[#FF6600] px-4 py-2.5 text-xs font-bold text-white disabled:bg-slate-300">{isProcessing ? 'Submitting...' : 'Submit transfer for review'}</button></div>
            </div>
          )}

          {/* Retention & Expiry Policy Note per Prompt 4 */}
          <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
            <p className="font-bold text-slate-800 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
              <span>Listing Retention & Subscription Policy:</span>
            </p>
            <p>
              When a paid plan expires or is downgraded, your existing listings are <strong>never deleted</strong>. Listings above the free threshold remain saved in your dashboard as draft/paused so you can easily reactivate or rotate them anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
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
  onSelectPlan: (plan: SellerPlanConfig, interval: 'monthly' | 'annual') => void;
}

export const SellerPlansModal: React.FC<SellerPlansModalProps> = ({
  isOpen,
  onClose,
  plans,
  currentSubscription,
  onSelectPlan,
}) => {
  const [billingInterval, setBillingInterval] = useState<'monthly' | 'annual'>('monthly');
  const [selectedPlanId, setSelectedPlanId] = useState<string>(currentSubscription.planId || 'plan-starter');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUpgrade = (plan: SellerPlanConfig) => {
    setIsProcessing(true);

    setTimeout(() => {
      onSelectPlan(plan, billingInterval);
      setSuccessMessage(`Successfully updated your subscription to ${plan.name}!`);
      setIsProcessing(false);
      setTimeout(() => {
        setSuccessMessage(null);
        onClose();
      }, 1800);
    }, 1000);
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

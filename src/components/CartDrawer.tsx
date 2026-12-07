import React, { useState } from 'react';
import { 
  X, 
  Trash2, 
  ShieldCheck, 
  ArrowRight, 
  ShoppingBag, 
  CheckCircle2, 
  Lock,
  Building2
} from 'lucide-react';
import { CartItem, DiasDealFeeConfig } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onRemoveItem: (productId: string) => void;
  selectedCurrency: string;
  currencyRate: number;
  currencySymbol: string;
  onClearCart: () => void;
  onCreateOrder: () => Promise<{ reference: string; serviceFeeMinor: number; amountMinor: number; authorizationUrl: string }>;
  diasDealFees: DiasDealFeeConfig;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onRemoveItem,
  currencyRate,
  currencySymbol,
  onClearCart,
  onCreateOrder,
  diasDealFees,
}) => {
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'payment' | 'success'>('cart');
  const [orderRef, setOrderRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedFeeMinor, setConfirmedFeeMinor] = useState<number | null>(null);
  const [confirmedAmountMinor, setConfirmedAmountMinor] = useState<number | null>(null);
  const [authorizationUrl, setAuthorizationUrl] = useState('');

  if (!isOpen) return null;

  // Listings are stored and charged in NGN minor units; display the same currency Paystack will collect.
  const subtotalNGN = cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const formatNGN = (amount: number) => '₦' + amount.toLocaleString('en-NG', { maximumFractionDigits: 2 });
  const estimatedFeeMinor = Math.round(subtotalNGN * 100 * diasDealFees.buyerFeePercent / 100) + diasDealFees.buyerFeeFixedMinor;
  const serviceFeeMinor = confirmedFeeMinor ?? estimatedFeeMinor;
  const totalPayableNGN = subtotalNGN + serviceFeeMinor / 100;

  const handleCompleteOrder = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await onCreateOrder();
      setOrderRef(result.reference);
      setConfirmedFeeMinor(result.serviceFeeMinor);
      setConfirmedAmountMinor(result.amountMinor);
      setAuthorizationUrl(result.authorizationUrl);
      setCheckoutStep('payment');
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Your order request could not be sent.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinish = () => {
    setCheckoutStep('cart');
    setConfirmedFeeMinor(null);
    setConfirmedAmountMinor(null);
    setAuthorizationUrl('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div 
        className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#0A3D2E]" />
            <h2 className="text-base font-bold text-slate-900">
              {checkoutStep === 'cart' && `Shopping Bag (${cartItems.length})`}
              {checkoutStep === 'checkout' && 'Dias Deal Checkout'}
              {checkoutStep === 'payment' && 'Confirm Dias Payment'}
              {checkoutStep === 'success' && 'Opening Dias Payment'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {checkoutStep === 'cart' && (
            <>
              {cartItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                  <ShoppingBag className="w-12 h-12 stroke-1 mb-3 text-slate-300" />
                  <h3 className="text-sm font-bold text-slate-700 mb-1">Your bag is empty</h3>
                  <p className="text-xs text-slate-500 max-w-xs mb-4">
                    Explore authentic African foods, textiles, electronics, and diaspora artisan items.
                  </p>
                  <button
                    onClick={onClose}
                    className="px-4 py-2 bg-[#0A3D2E] text-white text-xs font-bold rounded-lg hover:bg-[#104C3B] transition-colors cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cartItems.map((item) => {
                    const itemConvertedPrice = item.product.price;

                    return (
                      <div
                        key={item.product.id}
                        className="p-3 bg-[#FAF8F5] rounded-xl border border-slate-200/80 flex flex-col gap-2.5"
                      >
                        <div className="flex items-start gap-3">
                          <img
                            src={item.product.images[0]}
                            alt={item.product.title}
                            className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-200 bg-white"
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-slate-900 line-clamp-1">
                              {item.product.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Seller: {item.product.seller.storeName}
                            </p>
                            <span className="text-xs font-extrabold text-[#0A3D2E] tabular-numbers mt-1 block">
                              {formatNGN(itemConvertedPrice)}
                            </span>
                          </div>

                          <button
                            onClick={() => onRemoveItem(item.product.id)}
                            className="text-slate-400 hover:text-red-500 p-1 transition-colors cursor-pointer"
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-200/60 pt-2 text-xs">
                          <span className="font-semibold text-slate-600">Quantity</span>
                          <span className="font-extrabold text-slate-900">{item.quantity} (one listing)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {checkoutStep === 'checkout' && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-slate-700">
                <p className="text-[11px] leading-relaxed">Direct Deal remains free of Dias transaction commission. This optional Dias Deal route displays any configured service fee separately before payment.</p>
              </div>
              <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-orange-950 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldCheck className="h-4 w-4 text-[#FF6600]" />
                  <span>Review Dias Deal</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  This is the Dias Deal route. Pay through Paystack and Dias will create an order after payment is confirmed. Delivery is arranged with the seller. Dias checkout currently collects payment into its merchant account; funds are not yet held in escrow pending inspection.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <h4 className="mb-2 font-bold text-slate-900">Items in your Dias Deal</h4>
                {cartItems.map(item => (
                  <div key={item.product.id} className="flex justify-between gap-3 py-1.5">
                    <span className="min-w-0 truncate text-slate-600">{item.product.title}</span>
                    <strong className="shrink-0 text-slate-900">{formatNGN(item.product.price)}</strong>
                  </div>
                ))}
              </div>
              {submitError && <p role="alert" className="rounded-lg bg-red-50 p-2.5 text-xs font-semibold text-red-700">{submitError}</p>}
            </div>
          )}

          {checkoutStep === 'payment' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-950">
                <p className="font-bold text-sm">Your final checkout amount is ready</p>
                <p className="text-xs mt-1 leading-relaxed">The amount below is calculated by Dias and locked to this payment reference. Review it before continuing to Paystack.</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-600">Items subtotal</span><strong>{formatNGN(subtotalNGN)}</strong></div>
                <div className="flex justify-between"><span className="text-slate-600">Dias Deal service fee</span><strong>{formatNGN((confirmedFeeMinor ?? 0) / 100)}</strong></div>
                <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold"><span>Total to Paystack</span><strong className="text-[#0A3D2E]">{formatNGN((confirmedAmountMinor ?? 0) / 100)}</strong></div>
              </div>
              <p className="text-[11px] text-slate-500">Payment reference: <span className="font-mono">{orderRef}</span></p>
            </div>
          )}

          {checkoutStep === 'success' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-[#0A3D2E] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Dias payment page opened</h3>
              <p className="text-xs text-slate-500 font-mono">Reference: {orderRef}</p>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                You are being redirected to Paystack. Keep this reference if you need help. Your order will appear in the Orders tab after Dias confirms payment.
              </p>
            </div>
          )}
        </div>

        {/* Drawer Footer & Checkout Button */}
        {cartItems.length > 0 && (
          <div className="p-4 border-t border-slate-200 bg-[#FAF8F5] space-y-3">
            {checkoutStep !== 'success' && (
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="tabular-numbers font-medium text-slate-800">
                    {formatNGN(subtotalNGN)}
                  </span>
                </div>
                {checkoutStep === 'checkout' && (
                  <div className="flex justify-between">
                    <span>Dias Deal service fee:</span>
                    <span className="tabular-nums font-medium text-slate-800">{formatNGN(serviceFeeMinor / 100)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Delivery:</span>
                  <span className="tabular-numbers font-medium text-slate-800">Agreed with seller</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>{checkoutStep === 'checkout' ? 'Total payable now:' : 'Items subtotal:'}</span>
                  <span className="text-[#0A3D2E] tabular-numbers">
                    {formatNGN(checkoutStep === 'checkout' ? totalPayableNGN : subtotalNGN)}
                  </span>
                </div>
              </div>
            )}

            {checkoutStep === 'cart' && (
              <button
                onClick={() => { setConfirmedFeeMinor(null); setConfirmedAmountMinor(null); setAuthorizationUrl(''); setCheckoutStep('checkout'); }}
                className="w-full py-3 bg-[#0A3D2E] hover:bg-[#104C3B] active:scale-98 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Review Dias Deal</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {checkoutStep === 'payment' && (
              <div className="flex gap-2">
                <button
                  onClick={() => setCheckoutStep('checkout')}
                  className="w-1/3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl cursor-pointer"
                >Back</button>
                <button
                  onClick={() => { if (authorizationUrl) window.location.assign(authorizationUrl); }}
                  disabled={!authorizationUrl}
                  className="w-2/3 py-2.5 bg-[#0A3D2E] hover:bg-[#104C3B] text-white font-bold text-xs rounded-xl cursor-pointer disabled:opacity-60"
                >Pay {formatNGN((confirmedAmountMinor ?? 0) / 100)} on Paystack</button>
              </div>
            )}

            {checkoutStep === 'checkout' && (
              <div className="flex gap-2">
                <button
                  onClick={() => setCheckoutStep('cart')}
                  className="w-1/3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  onClick={() => void handleCompleteOrder()}
                  disabled={submitting}
                  className="w-2/3 py-2.5 bg-[#0A3D2E] hover:bg-[#104C3B] active:scale-98 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
                >
                  <span>{submitting ? 'Opening Paystack…' : 'Continue to Paystack'}</span>
                </button>
              </div>
            )}

            {checkoutStep === 'success' && (
              <button
                onClick={handleFinish}
                className="w-full py-3 bg-[#0A3D2E] hover:bg-[#104C3B] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
              >
                Back to Marketplace
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

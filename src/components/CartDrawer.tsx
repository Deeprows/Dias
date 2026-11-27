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
import { CartItem } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onToggleHubInspection: (productId: string) => void;
  selectedCurrency: string;
  currencyRate: number;
  currencySymbol: string;
  onClearCart: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onToggleHubInspection,
  currencyRate,
  currencySymbol,
  onClearCart,
}) => {
  const [checkoutStep, setCheckoutStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [orderRef, setOrderRef] = useState('');

  if (!isOpen) return null;

  // Calculate Subtotals
  const subtotalUSD = cartItems.reduce(
    (acc, item) => acc + item.product.price * item.quantity,
    0
  );

  const hubInspectionUSD = cartItems.reduce(
    (acc, item) => acc + (item.includeHubInspection ? 15 * item.quantity : 0),
    0
  );

  const shippingEstimateUSD = cartItems.length > 0 ? 18 : 0;
  const totalUSD = subtotalUSD + hubInspectionUSD + shippingEstimateUSD;

  const convertedSubtotal = Math.round(subtotalUSD * currencyRate);
  const convertedHubInspection = Math.round(hubInspectionUSD * currencyRate);
  const convertedShipping = Math.round(shippingEstimateUSD * currencyRate);
  const convertedTotal = Math.round(totalUSD * currencyRate);

  const handleCompleteOrder = () => {
    const randomRef = 'DM-ORD-' + Math.floor(100000 + Math.random() * 900000);
    setOrderRef(randomRef);
    setCheckoutStep('success');
  };

  const handleFinish = () => {
    onClearCart();
    setCheckoutStep('cart');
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
              {checkoutStep === 'checkout' && 'Verification & Checkout'}
              {checkoutStep === 'success' && 'Order Confirmed'}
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
                    const itemConvertedPrice = Math.round(item.product.price * currencyRate);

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
                              {currencySymbol}{itemConvertedPrice.toLocaleString()}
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

                        {/* Quantity & Hub Inspection Checkbox */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                          {/* Quantity selector */}
                          <div className="flex items-center border border-slate-300 rounded-md bg-white">
                            <button
                              onClick={() => onUpdateQuantity(item.product.id, item.quantity - 1)}
                              className="px-2 py-0.5 text-slate-600 hover:bg-slate-100 font-bold"
                            >
                              -
                            </button>
                            <span className="px-2.5 text-xs font-bold tabular-numbers">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQuantity(item.product.id, item.quantity + 1)}
                              className="px-2 py-0.5 text-slate-600 hover:bg-slate-100 font-bold"
                            >
                              +
                            </button>
                          </div>

                          {/* Hub Inspection Toggle */}
                          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-medium text-slate-700">
                            <input
                              type="checkbox"
                              checked={item.includeHubInspection}
                              onChange={() => onToggleHubInspection(item.product.id)}
                              className="rounded border-slate-300 text-[#0A3D2E] focus:ring-emerald-500"
                            />
                            <span className="flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
                              <span>Hub Inspection</span>
                            </span>
                          </label>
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
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-900/10 space-y-1.5 text-emerald-950">
                <div className="flex items-center gap-1.5 font-bold text-[#0A3D2E]">
                  <Building2 className="w-4 h-4 text-emerald-700" />
                  <span>Escrow & Physical Hub Routing</span>
                </div>
                <p className="text-[11px] text-emerald-900/90 leading-relaxed">
                  Your funds are protected. Items selected for physical hub inspection are delivered to the local regional hub, 
                  examined by certified staff, and certified before courier dispatch.
                </p>
              </div>

              {/* Delivery Address Form Simulation */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900">Delivery Address</h4>
                <input
                  type="text"
                  placeholder="Full Name"
                  defaultValue="Kofi Mensah"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
                <input
                  type="text"
                  placeholder="Street Address"
                  defaultValue="45 Kensington High Street"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    defaultValue="London"
                    className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Postal Code"
                    defaultValue="W8 5ED"
                    className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900">Protected Payment Method</h4>
                <div className="p-2.5 rounded-lg border-2 border-[#0A3D2E] bg-emerald-50/40 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#0A3D2E]" />
                    <span className="font-semibold text-slate-900">Diaspora Card & Escrow Pay</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-sm">
                    Verified Gate
                  </span>
                </div>
              </div>
            </div>
          )}

          {checkoutStep === 'success' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-14 h-14 bg-emerald-100 text-[#0A3D2E] rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Order Placed Successfully!</h3>
              <p className="text-xs text-slate-500 font-mono">Reference: {orderRef}</p>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xs mx-auto">
                A verification case has been created. The seller has been notified to present the item for hub inspection. 
                You can track every stage directly in your Orders tab.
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
                    {currencySymbol}{convertedSubtotal.toLocaleString()}
                  </span>
                </div>
                {convertedHubInspection > 0 && (
                  <div className="flex justify-between text-emerald-800">
                    <span>Hub Physical Inspection:</span>
                    <span className="tabular-numbers font-semibold">
                      +{currencySymbol}{convertedHubInspection.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Courier Shipping:</span>
                  <span className="tabular-numbers font-medium text-slate-800">
                    {currencySymbol}{convertedShipping.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total Amount:</span>
                  <span className="text-[#0A3D2E] tabular-numbers">
                    {currencySymbol}{convertedTotal.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {checkoutStep === 'cart' && (
              <button
                onClick={() => setCheckoutStep('checkout')}
                className="w-full py-3 bg-[#0A3D2E] hover:bg-[#104C3B] active:scale-98 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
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
                  onClick={handleCompleteOrder}
                  className="w-2/3 py-2.5 bg-[#0A3D2E] hover:bg-[#104C3B] active:scale-98 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Authorize Payment</span>
                </button>
              </div>
            )}

            {checkoutStep === 'success' && (
              <button
                onClick={handleFinish}
                className="w-full py-3 bg-[#0A3D2E] hover:bg-[#104C3B] text-white font-bold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer"
              >
                Done / Back to Marketplace
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

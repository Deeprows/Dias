import React from 'react';
import { CheckCircle2, Clock3, Package, XCircle } from 'lucide-react';

interface OrdersScreenProps {
  orders: any[];
  userId: string;
  loading?: boolean;
  onUpdateStatus: (orderId: string, status: 'accepted' | 'rejected' | 'cancelled' | 'completed') => Promise<void>;
}

const money = (minor: number, currency = 'NGN') => {
  const amount = Number(minor || 0) / 100;
  return currency === 'NGN' ? '₦ ' + amount.toLocaleString('en-NG', { maximumFractionDigits: 0 }) : currency + ' ' + amount.toFixed(2);
};

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ orders, userId, loading = false, onUpdateStatus }) => {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 pb-24">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">My order requests</h2>
        <p className="mt-1 text-xs text-slate-500">Track requests you've sent and requests buyers have sent to you.</p>
      </div>
      {loading && <p className="rounded-xl bg-white p-4 text-sm text-slate-500">Loading your orders…</p>}
      {!loading && orders.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Package className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-800">No order requests yet</p>
          <p className="mt-1 text-xs text-slate-500">When you request an item or a buyer contacts you through checkout, it will appear here.</p>
        </div>
      )}
      {orders.map(order => {
        const isSeller = order.seller_id === userId;
        const status = String(order.status || 'pending');
        return (
          <article key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{isSeller ? 'Incoming buyer request' : 'Your purchase request'}</p>
                <p className="mt-0.5 font-mono text-xs font-bold text-slate-800">#{String(order.id).slice(-8).toUpperCase()}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold capitalize ${status === 'completed' ? 'bg-emerald-100 text-emerald-800' : status === 'rejected' || status === 'cancelled' ? 'bg-red-100 text-red-700' : status === 'accepted' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'}`}>{status.replace('_',' ')}</span>
            </div>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500">{isSeller ? 'Buyer' : 'Seller'}</span>
                <strong className="text-slate-900">{isSeller ? order.buyer_name : order.seller_name}</strong>
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                {(order.items || []).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                    <span className="min-w-0 truncate font-semibold text-slate-700">{item.title_snapshot}</span>
                    <span className="shrink-0 font-bold text-slate-900">{money(item.price_minor, order.currency)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-500">Item subtotal</span>
                <strong className="text-sm text-slate-900">{money(order.subtotal_minor, order.currency)}</strong>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-500">{order.refund_status === 'processed' ? 'The refund has been processed by Paystack. Your bank or payment provider may take additional time to reflect it.' : order.refund_status === 'failed' ? 'Paystack could not complete this refund. Contact Dias support and quote this order reference.' : order.refund_status === 'needs-attention' ? 'Paystack needs additional information to complete this refund. Contact Dias support.' : order.refund_status ? 'Refund status: ' + String(order.refund_status).replace('-', ' ') + '. Dias is tracking the refund with Paystack.' : order.payment_status === 'success' ? 'Payment confirmed through Dias checkout. Coordinate delivery and any agreed inspection details with the seller.' : 'Payment is not confirmed through Dias checkout for this order. Contact Dias support before sending additional money.'}</p>
              <div className="flex flex-wrap gap-2">
                {isSeller && status === 'pending' && (
                  <>
                    <button onClick={() => void onUpdateStatus(order.id, 'accepted')} className="flex-1 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />Accept request</button>
                    <button onClick={() => void onUpdateStatus(order.id, 'rejected')} className="flex-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700"><XCircle className="mr-1 inline h-3.5 w-3.5" />Decline</button>
                  </>
                )}
                {isSeller && status === 'accepted' && (
                  <p className="w-full rounded-xl bg-blue-50 px-3 py-2.5 text-center text-xs font-semibold text-blue-800">Waiting for the buyer to confirm receipt</p>
                )}
                {!isSeller && status === 'accepted' && (
                  <button onClick={() => void onUpdateStatus(order.id, 'completed')} className="w-full rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white">Confirm item received</button>
                )}
                {!isSeller && status === 'pending' && (
                  <button onClick={() => void onUpdateStatus(order.id, 'cancelled')} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700">Cancel request</button>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};

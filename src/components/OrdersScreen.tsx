import React, { useState } from 'react';
import { CheckCircle2, Package, XCircle, Truck, ShieldAlert, Clock3 } from 'lucide-react';

interface OrdersScreenProps {
  orders: any[];
  userId: string;
  loading?: boolean;
  onUpdateStatus: (orderId: string, status: 'accepted' | 'rejected' | 'cancelled' | 'completed') => Promise<void>;
  onUpdateDelivery: (orderId: string, status: 'preparing' | 'shipped' | 'delivered' | 'collected') => Promise<void>;
  onOpenDispute: (orderId: string, reason: string, details: string) => Promise<void>;
}

const money = (minor: number, currency = 'NGN') => {
  const amount = Number(minor || 0) / 100;
  return currency === 'NGN' ? '₦ ' + amount.toLocaleString('en-NG', { maximumFractionDigits: 0 }) : currency + ' ' + amount.toFixed(2);
};

export const OrdersScreen: React.FC<OrdersScreenProps> = ({ orders, userId, loading = false, onUpdateStatus, onUpdateDelivery, onOpenDispute }) => {
  const [disputeOrderId, setDisputeOrderId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('Item not received');
  const [disputeDetails, setDisputeDetails] = useState('');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const runAction = async (orderId: string, action: () => Promise<void>) => {
    if (busyOrderId) return;
    setBusyOrderId(orderId);
    try { await action(); } catch { /* The parent handler displays the failure message. */ } finally { setBusyOrderId(null); }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 p-4 pb-24">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">My Dias Deals</h2>
        <p className="mt-1 text-xs text-slate-500">Track Dias checkout purchases, delivery updates and your 24-hour inspection window. Direct Deals arranged privately with sellers do not appear here.</p>
      </div>
      {loading && <p className="rounded-xl bg-white p-4 text-sm text-slate-500">Loading your orders…</p>}
      {!loading && orders.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Package className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-sm font-bold text-slate-800">No Dias Deals yet</p>
          <p className="mt-1 text-xs text-slate-500">Orders placed through Dias checkout will appear here. Direct Deals are arranged between buyer and seller.</p>
        </div>
      )}
      {orders.map(order => {
        const isSeller = order.seller_id === userId;
        const status = String(order.status || 'pending');
        const fulfillment = String(order.fulfillment_status || 'awaiting_seller');
        const hasDispute = ['pending', 'reviewing'].includes(String(order.dispute_status || ''));
        const deadline = order.inspection_deadline ? new Date(order.inspection_deadline) : null;
        const inspectionOpen = !!deadline && Date.now() <= deadline.getTime();
        return (
          <article key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{isSeller ? 'Incoming Dias Deal' : 'Your Dias Deal'}</p>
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
                  <div key={item.id || item.listing_id} className="flex items-center justify-between gap-3 p-3 text-xs">
                    <span className="min-w-0 truncate font-semibold text-slate-700">{item.title_snapshot}</span>
                    <span className="shrink-0 font-bold text-slate-900">{money(item.price_minor, order.currency)}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-500">Item subtotal</span>
                <strong className="text-sm text-slate-900">{money(order.subtotal_minor, order.currency)}</strong>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600">
                <p><strong className="text-slate-800">Payment:</strong> {order.payment_status === 'success' ? 'Confirmed through Dias checkout' : 'Not confirmed'}</p>
                <p className="mt-1"><strong className="text-slate-800">Delivery:</strong> {fulfillment.replace('_',' ')}</p>
                {order.delivery_reference && <p className="mt-1"><strong className="text-slate-800">Tracking / collection reference:</strong> {order.delivery_reference}</p>}
                {order.delivery_note && <p className="mt-1">{order.delivery_note}</p>}
                {deadline && <p className="mt-1"><strong className="text-slate-800">Inspection deadline:</strong> {deadline.toLocaleString()}</p>}
                {hasDispute && <p className="mt-2 font-bold text-amber-800">Dispute {order.dispute_status}: Dias Support is reviewing this order.</p>}
                {order.refund_status === 'processed' ? <p className="mt-2 text-emerald-700">Refund processed by Paystack. Your bank may take additional time to reflect it.</p> : order.refund_status === 'failed' || order.refund_status === 'needs-attention' ? <p className="mt-2 text-red-700">Refund needs support attention. Contact Dias and quote this order reference.</p> : order.refund_status ? <p className="mt-2">Refund status: {String(order.refund_status).replace('-', ' ')}.</p> : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {isSeller && status === 'pending' && (
                  <>
                    <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateStatus(order.id, 'accepted'))} className="flex-1 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white"><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />Accept</button>
                    <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateStatus(order.id, 'rejected'))} className="flex-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-bold text-red-700"><XCircle className="mr-1 inline h-3.5 w-3.5" />Decline</button>
                  </>
                )}
                {isSeller && status === 'accepted' && !['delivered','collected'].includes(fulfillment) && (
                  <>
                    {fulfillment === 'awaiting_seller' && <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateDelivery(order.id, 'preparing'))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700">Mark preparing</button>}
                    {['awaiting_seller','preparing'].includes(fulfillment) && <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateDelivery(order.id, 'shipped'))} className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700"><Truck className="mr-1 inline h-3.5 w-3.5" />Mark shipped</button>}
                    <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateDelivery(order.id, 'delivered'))} className="rounded-xl bg-blue-700 px-3 py-2.5 text-xs font-bold text-white">Mark delivered</button>
                    <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateDelivery(order.id, 'collected'))} className="rounded-xl bg-blue-50 px-3 py-2.5 text-xs font-bold text-blue-800">Buyer collected</button>
                  </>
                )}
                {!isSeller && status === 'accepted' && ['delivered','collected'].includes(fulfillment) && !hasDispute && (
                  <>
                    <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateStatus(order.id, 'completed'))} className="flex-1 rounded-xl bg-emerald-700 px-3 py-2.5 text-xs font-bold text-white">Confirm item received</button>
                    {inspectionOpen && <button onClick={() => { setDisputeOrderId(order.id); setDisputeReason('Item not received'); setDisputeDetails(''); }} className="flex-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-900"><ShieldAlert className="mr-1 inline h-3.5 w-3.5" />Report a problem</button>}
                  </>
                )}
                {!isSeller && status === 'pending' && (
                  <button disabled={busyOrderId === order.id} onClick={() => void runAction(order.id, () => onUpdateStatus(order.id, 'cancelled'))} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-bold text-slate-700">Cancel request</button>
                )}
                {!isSeller && status === 'accepted' && fulfillment === 'awaiting_seller' && <p className="w-full rounded-xl bg-blue-50 px-3 py-2.5 text-center text-xs font-semibold text-blue-800"><Clock3 className="mr-1 inline h-3.5 w-3.5" />Waiting for the seller to prepare and deliver your item</p>}
                {hasDispute && <p className="w-full rounded-xl bg-amber-50 px-3 py-2.5 text-center text-xs font-semibold text-amber-900">Dispute submitted. Do not confirm completion while Dias Support reviews it.</p>}
              </div>
              {disputeOrderId === order.id && (
                <form onSubmit={(event) => { event.preventDefault(); void runAction(order.id, async () => { await onOpenDispute(order.id, disputeReason, disputeDetails); setDisputeOrderId(null); }); }} className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <p className="text-xs font-extrabold text-amber-950">Report a problem with this order</p>
                  <select value={disputeReason} onChange={event => setDisputeReason(event.target.value)} className="w-full rounded-lg border border-amber-200 bg-white p-2 text-xs">
                    {['Item not received','Item is damaged','Item is significantly different from listing','Missing parts or quantity','Other'].map(reason => <option key={reason}>{reason}</option>)}
                  </select>
                  <textarea required maxLength={3000} value={disputeDetails} onChange={event => setDisputeDetails(event.target.value)} placeholder="Explain what happened. Include relevant details for Dias Support." className="w-full rounded-lg border border-amber-200 bg-white p-2 text-xs" rows={3} />
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setDisputeOrderId(null)} className="flex-1 rounded-lg border border-amber-200 bg-white py-2 text-xs font-bold text-slate-700">Cancel</button>
                    <button type="submit" disabled={busyOrderId === order.id || !disputeDetails.trim()} className="flex-1 rounded-lg bg-amber-800 py-2 text-xs font-bold text-white disabled:opacity-50">Submit dispute</button>
                  </div>
                </form>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
};

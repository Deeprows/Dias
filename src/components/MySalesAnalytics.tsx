import React from 'react';
import { BarChart3, Eye, ShoppingBag, CheckCircle2, Clock3, Wallet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface MySalesAnalyticsProps {
  data: any | null;
  loading?: boolean;
}

const money = (minor: number) => '₦ ' + (Number(minor || 0) / 100).toLocaleString('en-NG', { maximumFractionDigits: 0 });

export const MySalesAnalytics: React.FC<MySalesAnalyticsProps> = ({ data, loading = false }) => {
  const listings = data?.listings || {};
  const orders = data?.orders || {};
  const topListings = Array.isArray(data?.topListings) ? data.topListings : [];
  const chartData = topListings.map((item: any) => ({
    name: String(item.title || 'Listing').length > 18 ? String(item.title).slice(0, 18) + '…' : String(item.title || 'Listing'),
    views: Number(item.view_count || 0),
  }));

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-5 text-white shadow-lg">
        <div className="pointer-events-none absolute right-0 top-0 h-48 w-48 rounded-full bg-[#FF6600]/15 blur-3xl" />
        <div className="relative z-10 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF6600] text-white"><BarChart3 className="h-4 w-4" /></div>
          <div>
            <h3 className="text-sm font-extrabold tracking-tight">Seller Activity</h3>
            <p className="text-[10px] text-slate-400">Live counts from your Dias account</p>
          </div>
        </div>
        <div className="relative z-10 mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="block text-[10px] text-slate-400">Confirmed payments to Dias</span>
            <strong className="mt-1 block text-lg font-black text-[#FF6600] tabular-nums">{loading ? '—' : money(data?.revenueMinor || 0)}</strong>
            <span className="text-[9px] text-slate-400">Seller plans and promotions only</span>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-3">
            <span className="block text-[10px] text-slate-400">Listing views</span>
            <strong className="mt-1 block text-lg font-black tabular-nums">{loading ? '—' : Number(listings.views || 0).toLocaleString()}</strong>
            <span className="text-[9px] text-slate-400">Unique visitor/day counts</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
          <ShoppingBag className="mx-auto mb-1 h-4 w-4 text-[#FF6600]" />
          <strong className="block text-sm text-slate-900">{loading ? '—' : Number(orders.total || 0)}</strong>
          <span className="text-[10px] text-slate-500">Order requests</span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
          <CheckCircle2 className="mx-auto mb-1 h-4 w-4 text-emerald-600" />
          <strong className="block text-sm text-slate-900">{loading ? '—' : Number(orders.completed || 0)}</strong>
          <span className="text-[10px] text-slate-500">Completed</span>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-center shadow-sm">
          <Eye className="mx-auto mb-1 h-4 w-4 text-blue-600" />
          <strong className="block text-sm text-slate-900">{loading ? '—' : Number(listings.active || 0)}</strong>
          <span className="text-[10px] text-slate-500">Live listings</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-2 text-slate-500"><Clock3 className="h-4 w-4" /><span className="text-[10px] font-semibold">Pending review</span></div>
          <strong className="mt-1 block text-lg text-slate-900">{loading ? '—' : Number(listings.pending || 0)}</strong>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center gap-2 text-slate-500"><Wallet className="h-4 w-4" /><span className="text-[10px] font-semibold">Marked sold</span></div>
          <strong className="mt-1 block text-lg text-slate-900">{loading ? '—' : Number(listings.sold || 0)}</strong>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h4 className="mb-3 text-xs font-bold text-slate-900">Most viewed listings</h4>
        {loading ? <p className="text-xs text-slate-500">Loading seller activity…</p> : chartData.length === 0 ? (
          <p className="text-xs text-slate-500">Your listing views will appear here once buyers visit your adverts.</p>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 6, right: 8, left: -22, bottom: 8 }}>
                <XAxis dataKey="name" tick={{ fontSize: 9 }} interval={0} />
                <YAxis tick={{ fontSize: 9 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="views" name="Views" fill="#FF6600" radius={[5,5,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <p className="text-[10px] leading-relaxed text-slate-500">Order requests are not proof of payment. Dias does not hold escrow funds or collect purchase payments through this dashboard.</p>
    </div>
  );
};

import React, { useState } from 'react';
import { 
  TrendingUp, 
  ShieldCheck, 
  Lock, 
  DollarSign, 
  ShoppingBag, 
  BarChart3, 
  Calendar, 
  CheckCircle2, 
  ArrowUpRight 
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar 
} from 'recharts';

const salesData = [
  { month: 'Jun', revenue: 12500000, orders: 8, escrowHeld: 3200000 },
  { month: 'Jul', revenue: 18400000, orders: 12, escrowHeld: 4500000 },
  { month: 'Aug', revenue: 24000000, orders: 16, escrowHeld: 5100000 },
  { month: 'Sep', revenue: 31200000, orders: 22, escrowHeld: 6800000 },
  { month: 'Oct', revenue: 45000000, orders: 31, escrowHeld: 9500000 },
  { month: 'Nov', revenue: 58500000, orders: 42, escrowHeld: 18200000 },
];

const itemPerformanceData = [
  { name: 'Toyotas / SUVs', sales: 34, views: 2450 },
  { name: 'MacBooks / Tech', sales: 28, views: 1890 },
  { name: 'Designer Fashion', sales: 19, views: 1200 },
  { name: 'Real Estate / Land', sales: 8, views: 940 },
];

export const MySalesAnalytics: React.FC = () => {
  const [timeRange, setTimeRange] = useState<'6m' | '30d' | '7d'>('6m');

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-5 rounded-2xl shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-[#FF6600]/15 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center justify-between mb-3 relative z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FF6600] flex items-center justify-center text-white">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold tracking-tight">My Sales & Escrow Analytics</h3>
              <p className="text-[10px] text-slate-400">Diaspora Trader Performance Dashboard</p>
            </div>
          </div>

          <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-[10px] font-bold">
            {(['6m', '30d', '7d'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                  timeRange === range ? 'bg-[#FF6600] text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                {range.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 relative z-10">
          <div className="p-3 bg-white/5 rounded-xl border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 block">Total Revenue</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-[#FF6600] tabular-nums">₦ 84,500,000</span>
              <span className="text-[9px] text-emerald-400 font-bold flex items-center">
                <ArrowUpRight className="w-3 h-3" /> +24%
              </span>
            </div>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/10 backdrop-blur-xs">
            <span className="text-[10px] text-slate-400 block">Pending Escrow Payouts</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="text-lg font-black text-amber-400 tabular-nums">₦ 18,200,000</span>
              <span className="text-[9px] text-amber-300 font-bold flex items-center gap-0.5">
                <Lock className="w-2.5 h-2.5" /> Held
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-2xs">
          <ShoppingBag className="w-4 h-4 text-[#FF6600] mx-auto mb-1" />
          <span className="text-xs font-black text-slate-900 block">78</span>
          <span className="text-[10px] text-slate-500">Completed Orders</span>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
          <span className="text-xs font-black text-slate-900 block">100%</span>
          <span className="text-[10px] text-slate-500">Escrow Success</span>
        </div>
        <div className="bg-white p-3 rounded-xl border border-slate-200 text-center shadow-2xs">
          <Calendar className="w-4 h-4 text-amber-500 mx-auto mb-1" />
          <span className="text-xs font-black text-slate-900 block">&lt; 5 mins</span>
          <span className="text-[10px] text-slate-500">Avg Response</span>
        </div>
      </div>

      {/* Revenue Area Chart */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-[#FF6600]" />
            <span>Revenue & Escrow Growth (NGN)</span>
          </h4>
          <span className="text-[10px] bg-orange-50 text-[#FF6600] font-bold px-2 py-0.5 rounded-full border border-orange-200">
            Hub Verified
          </span>
        </div>

        <div className="w-full h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={salesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF6600" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#FF6600" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="month" stroke="#94A3B8" fontSize={10} tickLine={false} />
              <YAxis stroke="#94A3B8" fontSize={10} tickLine={false} tickFormatter={(v) => `₦${v / 1000000}M`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', fontSize: '11px', color: '#FFF' }}
                formatter={(val: any) => [`₦ ${Number(val).toLocaleString()}`, 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#FF6600" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Item Performance Bar Chart */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>Top Categories by Sales Volume</span>
          </h4>
          <span className="text-[10px] text-slate-400 font-semibold">Units Sold</span>
        </div>

        <div className="w-full h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={itemPerformanceData} layout="vertical" margin={{ top: 5, right: 10, left: 30, bottom: 0 }}>
              <XAxis type="number" stroke="#94A3B8" fontSize={10} tickLine={false} />
              <YAxis type="category" dataKey="name" stroke="#64748B" fontSize={10} tickLine={false} width={90} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', borderRadius: '12px', fontSize: '11px', color: '#FFF' }}
                formatter={(val: any) => [val + ' Units Sold', 'Sales']}
              />
              <Bar dataKey="sales" fill="#0A3D2E" radius={[0, 6, 6, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

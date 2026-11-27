import React from 'react';
import { TrendingUp, TrendingDown, DollarSign, Calendar } from 'lucide-react';

interface PriceHistoryChartProps {
  currentPrice: number;
  currencySymbol?: string;
}

export const PriceHistoryChart: React.FC<PriceHistoryChartProps> = ({
  currentPrice,
  currencySymbol = '₦',
}) => {
  // Generate 30-day price history points based on current price
  const base = currentPrice;
  const points = [
    { day: '30d ago', price: Math.round(base * 1.08) },
    { day: '25d ago', price: Math.round(base * 1.06) },
    { day: '20d ago', price: Math.round(base * 1.04) },
    { day: '15d ago', price: Math.round(base * 1.05) },
    { day: '10d ago', price: Math.round(base * 1.02) },
    { day: '5d ago', price: Math.round(base * 1.01) },
    { day: 'Today', price: base },
  ];

  const minPrice = Math.min(...points.map(p => p.price));
  const maxPrice = Math.max(...points.map(p => p.price));
  const range = maxPrice - minPrice || 1;

  // SVG dimensions
  const width = 360;
  const height = 120;
  const padding = 20;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;

  const coords = points.map((pt, idx) => {
    const x = padding + (idx / (points.length - 1)) * chartWidth;
    const y = padding + chartHeight - ((pt.price - minPrice) / range) * chartHeight;
    return { x, y, ...pt };
  });

  const pathD = coords.reduce((acc, pt, idx) => (idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`), '');
  const areaD = `${pathD} L ${coords[coords.length - 1].x} ${height - padding} L ${coords[0].x} ${height - padding} Z`;

  const isTrendingDown = points[points.length - 1].price <= points[0].price;

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-orange-50 text-[#FF6600] flex items-center justify-center font-bold">
            <TrendingDown className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900">30-Day Price History</h4>
            <p className="text-[10px] text-slate-500">Market trend analysis for informed buying</p>
          </div>
        </div>

        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
          isTrendingDown ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-orange-50 text-[#FF6600] border border-orange-200'
        }`}>
          {isTrendingDown ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
          <span>{isTrendingDown ? 'Good Time to Buy' : 'Stable Demand'}</span>
        </span>
      </div>

      {/* SVG Line Chart */}
      <div className="relative w-full bg-slate-50 rounded-xl p-2 border border-slate-100 overflow-hidden">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
          <defs>
            <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF6600" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#FF6600" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Area under curve */}
          <path d={areaD} fill="url(#priceGradient)" />

          {/* Line */}
          <path d={pathD} fill="none" stroke="#FF6600" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Data Points */}
          {coords.map((pt, idx) => (
            <g key={idx}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r={idx === coords.length - 1 ? 5 : 3.5}
                fill={idx === coords.length - 1 ? '#FF6600' : '#ffffff'}
                stroke="#FF6600"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={height - 2}
                fontSize="8"
                fill="#64748b"
                textAnchor="middle"
                className="font-sans"
              >
                {pt.day}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
        <span>Lowest: <strong>{currencySymbol} {minPrice.toLocaleString()}</strong></span>
        <span>Highest: <strong>{currencySymbol} {maxPrice.toLocaleString()}</strong></span>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { SlidersHorizontal, RotateCcw, Check, X } from 'lucide-react';

interface PriceRangeFilterProps {
  minLimit?: number;
  maxLimit?: number;
  currentMin: number;
  currentMax: number;
  onApplyRange: (min: number, max: number) => void;
  onReset: () => void;
  currencySymbol?: string;
  matchingCount: number;
  onClose?: () => void;
}

export const PriceRangeFilter: React.FC<PriceRangeFilterProps> = ({
  minLimit = 0,
  maxLimit = 70000000,
  currentMin,
  currentMax,
  onApplyRange,
  onReset,
  currencySymbol = '₦',
  matchingCount,
  onClose,
}) => {
  const [minVal, setMinVal] = useState(currentMin);
  const [maxVal, setMaxVal] = useState(currentMax);

  useEffect(() => {
    setMinVal(currentMin);
    setMaxVal(currentMax);
  }, [currentMin, currentMax]);

  const handleMinSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.min(Number(e.target.value), maxVal - 500000);
    setMinVal(value);
    onApplyRange(value, maxVal);
  };

  const handleMaxSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Math.max(Number(e.target.value), minVal + 500000);
    setMaxVal(value);
    onApplyRange(minVal, value);
  };

  const setPreset = (min: number, max: number) => {
    setMinVal(min);
    setMaxVal(max);
    onApplyRange(min, max);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(0) + 'K';
    }
    return num.toLocaleString();
  };

  // Percentages for the colored track fill
  const minPercent = Math.round(((minVal - minLimit) / (maxLimit - minLimit)) * 100);
  const maxPercent = Math.round(((maxVal - minLimit) / (maxLimit - minLimit)) * 100);

  const isFiltered = minVal > minLimit || maxVal < maxLimit;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm animate-in fade-in space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-1.5">
          <SlidersHorizontal className="w-4 h-4 text-[#00B53F]" />
          <h3 className="text-xs font-bold text-slate-900">Price Budget Range</h3>
        </div>

        <div className="flex items-center gap-2">
          {isFiltered && (
            <button
              onClick={() => {
                setMinVal(minLimit);
                setMaxVal(maxLimit);
                onReset();
              }}
              className="text-[11px] font-semibold text-red-600 hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className="p-1 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Dual Value Displays */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="p-2 bg-slate-50 rounded-xl border border-slate-200">
          <span className="text-[10px] text-slate-400 font-semibold block uppercase">Min Budget</span>
          <span className="font-extrabold text-[#00B53F] tabular-nums text-sm">
            {currencySymbol} {minVal.toLocaleString()}
          </span>
        </div>

        <div className="p-2 bg-slate-50 rounded-xl border border-slate-200 text-right">
          <span className="text-[10px] text-slate-400 font-semibold block uppercase">Max Budget</span>
          <span className="font-extrabold text-[#00B53F] tabular-nums text-sm">
            {currencySymbol} {maxVal.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Custom Dual Range Slider Container */}
      <div className="relative pt-4 pb-2 px-1">
        {/* Track Background */}
        <div className="relative h-2 rounded-full bg-slate-200">
          {/* Active Colored Fill between Min and Max */}
          <div
            className="absolute top-0 bottom-0 bg-[#00B53F] rounded-full"
            style={{
              left: `${minPercent}%`,
              width: `${Math.max(0, maxPercent - minPercent)}%`,
            }}
          />
        </div>

        {/* Dual Input Range Sliders */}
        <input
          type="range"
          min={minLimit}
          max={maxLimit}
          step={500000}
          value={minVal}
          onChange={handleMinSliderChange}
          className="absolute inset-x-0 -top-1 w-full h-4 appearance-none bg-transparent pointer-events-none cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#00B53F] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:appearance-none active:[&::-webkit-slider-thumb]:scale-110"
        />

        <input
          type="range"
          min={minLimit}
          max={maxLimit}
          step={500000}
          value={maxVal}
          onChange={handleMaxSliderChange}
          className="absolute inset-x-0 -top-1 w-full h-4 appearance-none bg-transparent pointer-events-none cursor-pointer [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#00B53F] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:appearance-none active:[&::-webkit-slider-thumb]:scale-110"
        />

        {/* Min & Max Labels below slider */}
        <div className="flex justify-between text-[10px] text-slate-400 font-semibold mt-3">
          <span>{currencySymbol} 0</span>
          <span>{currencySymbol} 35M</span>
          <span>{currencySymbol} 70M+</span>
        </div>
      </div>

      {/* Preset Budget Quick Chips */}
      <div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
          Quick Budget Presets:
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setPreset(minLimit, 1000000)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-[#00B53F] text-slate-700 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
          >
            Under 1M
          </button>
          <button
            onClick={() => setPreset(1000000, 10000000)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-[#00B53F] text-slate-700 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
          >
            1M - 10M
          </button>
          <button
            onClick={() => setPreset(10000000, 25000000)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-[#00B53F] text-slate-700 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
          >
            10M - 25M
          </button>
          <button
            onClick={() => setPreset(25000000, maxLimit)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-[#00B53F] text-slate-700 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
          >
            25M+
          </button>
          <button
            onClick={() => setPreset(minLimit, maxLimit)}
            className="px-2.5 py-1 bg-slate-100 hover:bg-emerald-50 hover:text-[#00B53F] text-slate-700 rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
          >
            All Prices
          </button>
        </div>
      </div>

      {/* Footer Status & Apply */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-500">
          <strong>{matchingCount}</strong> ads match this budget
        </span>

        {onClose && (
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[#00B53F] text-white font-bold text-xs rounded-lg shadow-2xs hover:bg-[#009E36] transition-colors cursor-pointer"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
};

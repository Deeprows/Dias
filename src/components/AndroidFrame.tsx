import React, { useState, useEffect } from 'react';
import { Wifi, Battery, Signal, ArrowLeft, Circle, Square, Smartphone, Monitor } from 'lucide-react';

interface AndroidFrameProps {
  children: React.ReactNode;
  isAndroidMode: boolean;
  onToggleMode: () => void;
  onHardwareBack?: () => void;
}

export const AndroidFrame: React.FC<AndroidFrameProps> = ({
  children,
  isAndroidMode,
  onToggleMode,
  onHardwareBack,
}) => {
  const [currentTime, setCurrentTime] = useState('10:45');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!isAndroidMode) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-2 sm:p-6 overflow-x-hidden">
      {/* Top Controller Bar */}
      <div className="w-full max-w-[430px] flex items-center justify-between px-4 py-2 mb-3 bg-slate-800/90 text-white rounded-xl backdrop-blur-sm border border-slate-700/50 shadow-md">
        <div className="flex items-center gap-2 text-xs font-medium">
          <Smartphone className="w-4 h-4 text-emerald-400" />
          <span>Android Pixel 8 Preview</span>
        </div>
        <button
          onClick={onToggleMode}
          className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-colors cursor-pointer"
        >
          <Monitor className="w-3.5 h-3.5" />
          <span>Full Web View</span>
        </button>
      </div>

      {/* Android Device Outer Bezel */}
      <div className="relative w-full max-w-[420px] h-[860px] bg-black rounded-[48px] p-3 shadow-2xl ring-1 ring-slate-700/60 flex flex-col border-4 border-slate-800">
        {/* Hardware side buttons simulation */}
        <div className="absolute -right-2 top-28 w-1.5 h-12 bg-slate-700 rounded-r-md"></div>
        <div className="absolute -right-2 top-44 w-1.5 h-20 bg-slate-700 rounded-r-md"></div>

        {/* Device Screen Area */}
        <div className="relative w-full h-full bg-[#FAF8F5] rounded-[38px] overflow-hidden flex flex-col select-none">
          {/* Android Status Bar */}
          <div className="h-7 w-full bg-[#0A3D2E] text-white flex items-center justify-between px-6 text-[11px] font-medium tracking-tight shrink-0 z-50">
            <span>{currentTime}</span>

            {/* Front Camera Punch Hole */}
            <div className="w-3.5 h-3.5 bg-black rounded-full border border-slate-900 mx-auto"></div>

            <div className="flex items-center gap-2">
              <Signal className="w-3 h-3 text-slate-200" />
              <Wifi className="w-3 h-3 text-slate-200" />
              <div className="flex items-center gap-0.5">
                <span className="text-[10px]">92%</span>
                <Battery className="w-3 h-3 text-slate-200" />
              </div>
            </div>
          </div>

          {/* Scrollable Screen Content */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden relative">
            {children}
          </div>

          {/* Android System 3-Button Navigation Bar */}
          <div className="h-10 w-full bg-[#08291F] text-slate-400 flex items-center justify-around px-8 shrink-0 border-t border-emerald-950/40 z-50">
            {/* Back Button */}
            <button
              onClick={onHardwareBack}
              title="Android Back Button"
              className="p-2 hover:text-white transition-colors cursor-pointer active:scale-90"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            {/* Home Button */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              title="Android Home Button"
              className="p-2 hover:text-white transition-colors cursor-pointer active:scale-90"
            >
              <Circle className="w-3.5 h-3.5" />
            </button>
            {/* App Switcher Button */}
            <button
              onClick={onToggleMode}
              title="Switch Mode"
              className="p-2 hover:text-white transition-colors cursor-pointer active:scale-90"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

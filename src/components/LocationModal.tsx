import React, { useState } from 'react';
import { X, MapPin, Check, Building2, Navigation, Loader2 } from 'lucide-react';
import { CountryHub } from '../types';

interface LocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  countries: CountryHub[];
  activeCountry: CountryHub;
  activeCity: string;
  onSelectLocation: (country: CountryHub, city: string) => void;
}

export const LocationModal: React.FC<LocationModalProps> = ({
  isOpen,
  onClose,
  countries,
  activeCountry,
  activeCity,
  onSelectLocation,
}) => {
  const [selectedCountryCode, setSelectedCountryCode] = useState(activeCountry.code);
  const [isDetecting, setIsDetecting] = useState(false);

  if (!isOpen) return null;

  const currentCountry = countries.find(c => c.code === selectedCountryCode) || activeCountry;

  const handleAutoDetectLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setIsDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsDetecting(false);
        // Simulate geocoding position to nearest diaspora hub / city (e.g. Lagos, Ikeja or Nairobi)
        const detectedCountry = countries[0]; // Nigeria
        const detectedCity = 'Lagos, Ikeja';
        setSelectedCountryCode(detectedCountry.code);
        onSelectLocation(detectedCountry, detectedCity);
        onClose();
      },
      (error) => {
        setIsDetecting(false);
        alert('Unable to retrieve your location. Please select manually.');
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div 
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-[#FAF8F5]">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#FF6600]" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Choose Marketplace Location
              </h3>
              <p className="text-[11px] text-slate-500">
                Filter verified products and inspection hubs in your region
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Geolocation Auto-Detect Button */}
          <div className="pb-2">
            <button
              onClick={handleAutoDetectLocation}
              disabled={isDetecting}
              className="w-full py-2.5 bg-orange-50 hover:bg-orange-100 text-[#FF6600] border border-orange-200 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
            >
              {isDetecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Detecting GPS Location...</span>
                </>
              ) : (
                <>
                  <Navigation className="w-4 h-4" />
                  <span>Auto-Detect My GPS Location</span>
                </>
              )}
            </button>
          </div>

          {/* Countries list */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Select Country:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {countries.map((c) => {
                const isSelected = selectedCountryCode === c.code;
                return (
                  <button
                    key={c.code}
                    onClick={() => setSelectedCountryCode(c.code)}
                    className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF6600] text-white border-[#FF6600] shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    <span className="text-base">{c.flag}</span>
                    <span className="truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cities list in selected country */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Cities in {currentCountry.name}:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {currentCountry.cities.map((city) => {
                const isCurrentActive = activeCountry.code === currentCountry.code && activeCity === city;

                return (
                  <button
                    key={city}
                    onClick={() => {
                      onSelectLocation(currentCountry, city);
                      onClose();
                    }}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      isCurrentActive
                        ? 'bg-orange-50 text-[#FF6600] border-orange-600 ring-1 ring-orange-600'
                        : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                    }`}
                  >
                    <span>{city}</span>
                    {isCurrentActive && <Check className="w-3.5 h-3.5 text-[#FF6600]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Regional Inspection Hub Information */}
          <div className="p-3 bg-orange-50/70 rounded-xl border border-orange-900/10 text-xs text-slate-700">
            <div className="flex items-center gap-1.5 font-bold text-[#FF6600] mb-1">
              <Building2 className="w-4 h-4 text-[#FF6600]" />
              <span>{currentCountry.primaryHub.name}</span>
            </div>
            <p className="text-[11px] text-slate-600">{currentCountry.primaryHub.address}</p>
            <p className="text-[11px] text-orange-800 font-semibold mt-1">
              Status: {currentCountry.primaryHub.status} · {currentCountry.primaryHub.hours}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

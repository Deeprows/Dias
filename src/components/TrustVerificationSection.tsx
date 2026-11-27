import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Building2, 
  Eye, 
  CheckCircle2, 
  MapPin, 
  Clock, 
  Phone, 
  Lock, 
  FileCheck,
  ChevronRight
} from 'lucide-react';
import { SUPPORTED_COUNTRIES } from '../data/mockData';

export const TrustVerificationSection: React.FC = () => {
  const [selectedHubCountry, setSelectedHubCountry] = useState('NG');

  const activeHubCountry = SUPPORTED_COUNTRIES.find(c => c.code === selectedHubCountry) || SUPPORTED_COUNTRIES[0];

  return (
    <section id="inspection-hubs" className="py-12 bg-[#FAF8F5] border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section Header */}
        <div className="max-w-3xl mb-8">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2">
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
            <span>The Trust Guarantee</span>
            <span aria-hidden="true">·</span>
            <span>Zero Unchecked Transactions</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight">
            How Diaspora Mall Protects Your Purchases
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            Unlike unmoderated classified sites, every high-value item, luxury garment, electronics order, 
            and grocery bundle can be examined through our two-tier trust architecture.
          </p>
        </div>

        {/* 2-Tier Verification Methodology Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
          {/* Method A: Physical Hub Inspection */}
          <div className="bg-white rounded-2xl p-6 border border-emerald-900/20 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full pointer-events-none -z-0"></div>
            
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-xl bg-emerald-900 text-white flex items-center justify-center mb-4 shadow-sm">
                <Building2 className="w-6 h-6 text-[#D4AF37]" />
              </div>

              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-slate-900">Physical Hub Inspection</h3>
                <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100/70 px-2 py-0.5 rounded-sm">
                  Recommended
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-4">
                In-person physical examination at an authorized regional Diaspora Mall Inspection Hub.
              </p>

              <ul className="space-y-2.5 text-xs text-slate-700 mb-6">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Physical Item Arrival:</strong> Item received, unboxed, and logged by hub staff</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Testing & Authenticity:</strong> Serial numbers, textiles, hardware diagnostics, and seals tested</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Escrow Release Gate:</strong> Payment is only captured and courier dispatched once the inspection passes</span>
                </li>
              </ul>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0A3D2E]">
                <span>Available for high-value & fragile goods</span>
                <span className="text-slate-400">Hub fee from $10</span>
              </div>
            </div>
          </div>

          {/* Method B: Remote Verification */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="relative z-10">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#0A3D2E] flex items-center justify-center mb-4 border border-slate-200">
                <Eye className="w-6 h-6 text-emerald-700" />
              </div>

              <div className="flex items-center gap-2 mb-1">
                <h3 className="text-lg font-bold text-slate-900">Remote Verification</h3>
                <span className="text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-sm">
                  Standard
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-4">
                Digital forensic check of seller provenance, receipts, high-resolution media, and batch barcodes.
              </p>

              <ul className="space-y-2.5 text-xs text-slate-700 mb-6">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Seller Identity Verified:</strong> Government ID and business registration audited</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Live Evidence Review:</strong> Photos, batch stamps, and purchase invoices verified by inspectors</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span><strong>Buyer Dispute Window:</strong> 48-hour post-delivery window before seller payout release</span>
                </li>
              </ul>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Standard on everyday marketplace items</span>
                <span className="text-emerald-700">Included free</span>
              </div>
            </div>
          </div>
        </div>

        {/* Operational Hub Directory Widget */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-700" />
                <span>Authorized Inspection Hubs</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Visit or ship to our regional physical hubs for pre-sale verification and secure buyer collection
              </p>
            </div>

            {/* Country Hub Selector Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
              {SUPPORTED_COUNTRIES.map((c) => (
                <button
                  key={c.code}
                  onClick={() => setSelectedHubCountry(c.code)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedHubCountry === c.code
                      ? 'bg-[#0A3D2E] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{c.flag}</span>
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Active Hub Details Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">{activeHubCountry.primaryHub.name}</h4>
                <p className="text-xs text-slate-600 mt-0.5">{activeHubCountry.primaryHub.address}</p>
                <p className="text-[11px] text-slate-400 mt-1">{activeHubCountry.cities.join(', ')}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">Operating Hours</h4>
                <p className="text-xs text-slate-600 mt-0.5">{activeHubCountry.primaryHub.hours}</p>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span className="text-[11px] font-semibold text-emerald-800">
                    {activeHubCountry.primaryHub.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-slate-900">Security & Custody</h4>
                <p className="text-xs text-slate-600 mt-0.5">Climate-controlled vault, barcode tracking, 24/7 CCTV surveillance.</p>
                <p className="text-[11px] text-emerald-700 font-semibold mt-1">Full transit insurance included</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

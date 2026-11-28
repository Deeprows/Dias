import React from 'react';
import { ExternalLink, ShieldCheck, Info } from 'lucide-react';
import { AdBannerCampaign } from '../types';

interface AdBannerCardProps {
  campaign: AdBannerCampaign;
  onAdClick?: (campaignId: string) => void;
  className?: string;
}

export const AdBannerCard: React.FC<AdBannerCardProps> = ({
  campaign,
  onAdClick,
  className = '',
}) => {
  if (campaign.status !== 'active') return null;

  const handleClick = () => {
    if (onAdClick) {
      onAdClick(campaign.id);
    }
  };

  return (
    <div className={`relative bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl overflow-hidden border border-slate-700 shadow-md ${className}`}>
      {/* Top Banner Sponsored Label */}
      <div className="px-3 py-1 bg-slate-950/80 backdrop-blur-xs flex items-center justify-between text-[10px] text-slate-400 border-b border-slate-800">
        <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-amber-400">
          <Info className="w-3 h-3" />
          <span>Sponsored Advertisement</span>
        </div>
        <span className="text-[10px] text-slate-400 font-medium">Verified Partner · {campaign.advertiserName}</span>
      </div>

      {/* Main Content Area */}
      <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row items-center gap-4">
        {/* Ad Image / Creative */}
        <div className="w-full sm:w-40 h-24 rounded-xl overflow-hidden bg-slate-800 shrink-0 border border-slate-700 relative">
          <img
            src={campaign.imageUrl}
            alt={campaign.title}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>

        {/* Text & Action */}
        <div className="flex-1 min-w-0 text-center sm:text-left space-y-1.5">
          <h4 className="text-sm font-extrabold text-white leading-snug line-clamp-2">
            {campaign.title}
          </h4>
          <p className="text-[11px] text-slate-300">
            Special diaspora rates and zero transfer fees exclusively for Diaspora Mall community members.
          </p>

          <div className="pt-1 flex items-center justify-center sm:justify-start gap-2">
            <a
              href={campaign.targetUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleClick}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#FF6600] hover:bg-[#E05A00] text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <span>Learn More</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-[10px] text-slate-400">Sponsored link</span>
          </div>
        </div>
      </div>
    </div>
  );
};

import { Calendar, ShieldCheck } from 'lucide-react';
import type { CampaignResponse } from '@/features/campaign/types';
import type { DonationResponseData } from '@/features/donations/types/types';
import { getMediaUrl } from '@/shared/utils/media';
import { CampaignHeroProgress } from './CampaignDetailProgress';

interface CampaignDetailHeaderProps {
  campaign: CampaignResponse;
  donations: DonationResponseData[];
}

export function CampaignDetailHeader({ campaign, donations }: CampaignDetailHeaderProps) {
  const coverMedia = campaign.medias?.find((m) => m.isCover);
  const coverImageUrl = coverMedia?.url ? getMediaUrl(coverMedia.url) : '';

  const startDate = new Date(campaign.startDate || campaign.createdAt);
  const endDate = new Date(campaign.endDate || Date.now() + 86400000 * 30);
  const timeStr = `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <>
      {/* Keyframe for animated progress fill and pulse effects */}
      <style>{`
        @keyframes heroProgressFill {
          from { width: 0%; }
        }
        @keyframes heroFadeIn {
          from { opacity: 0; transform: scale(1.05); }
          to   { opacity: 1; transform: scale(1); }
        }
        @keyframes heroSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes badgePulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.03); }
        }
      `}</style>

      <div
        className="relative rounded-3xl overflow-hidden mb-8 bg-slate-950 border border-slate-200/5 shadow-[0_12px_40px_rgba(0,0,0,0.08)]"
        style={{ minHeight: '400px' }}
      >
        {/* Cover image — subtle scale-in on load */}
        {coverImageUrl ? (
          <img
            src={coverImageUrl}
            alt={campaign.title}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700"
            style={{ animation: 'heroFadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) both' }}
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-tr from-slate-900 to-indigo-950" />
        )}

        {/* Gradient overlay — stronger at bottom for legibility, with vignette style */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />

        {/* Content — fade up on load */}
        <div
          className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10"
          style={{ animation: 'heroSlideUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both' }}
        >
          {/* Category badges + verified badge */}
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            {campaign.categories && campaign.categories.length > 0 ? (
              campaign.categories.map((cat) => (
                <span
                  key={cat.id}
                  className="bg-white/10 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full border border-white/10 shadow-sm"
                >
                  {cat.name}
                </span>
              ))
            ) : (
              <span className="bg-white/10 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full border border-white/10 shadow-sm">
                {campaign.categoryName || 'Community'}
              </span>
            )}
            <span
              className="bg-emerald-500/90 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1 shadow-[0_2px_12px_rgba(16,185,129,0.3)] border border-emerald-400/25"
              style={{ animation: 'badgePulse 3s ease-in-out infinite' }}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-100 fill-emerald-600/30" /> Verified
              by mgm
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl sm:text-5xl font-bold text-white mb-3 tracking-tight leading-tight max-w-3xl font-display">
            {campaign.title}
          </h1>

          {/* Organizer & Timeline */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-slate-300 text-sm sm:text-base mb-5">
            <p className="flex items-center gap-1.5">
              <span>Organized by</span>
              <span className="text-white font-semibold underline decoration-white/20 underline-offset-4 decoration-2">
                {campaign.creatorName ||
                  ((campaign as unknown as Record<string, unknown>).organizerName as string) ||
                  'mgm Cares Team'}
              </span>
            </p>
            <span className="hidden sm:inline text-slate-500">•</span>
            <p className="flex items-center gap-1.5 text-slate-200 font-medium">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>{timeStr}</span>
            </p>
          </div>

          {/* Progress block — embedded directly below organizer */}
          <CampaignHeroProgress campaign={campaign} donations={donations} />
        </div>
      </div>
    </>
  );
}

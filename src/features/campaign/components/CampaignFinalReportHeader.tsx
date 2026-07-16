import { Calendar } from 'lucide-react';
import type { CampaignResponse } from '@/features/campaign/types';
import type { CampaignResult } from '@/features/campaign/types/finalPost';
import { parseUTCDate } from '@/shared/utils/format';
import { getMediaUrl } from '@/shared/utils/media';

interface CampaignFinalReportHeaderProps {
  campaign: CampaignResponse;
  campaignResult: CampaignResult;
}

export function CampaignFinalReportHeader({
  campaign,
  campaignResult,
}: CampaignFinalReportHeaderProps) {
  const closedDate = campaign.endDate
    ? new Date(campaign.endDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const publishedDate = campaignResult.publishedAt
    ? parseUTCDate(campaignResult.publishedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  const target = campaign.target ?? 0;
  const goalPct =
    target > 0
      ? Math.min(100, Math.round((campaignResult.totalRaised / target) * 100))
      : Math.round(campaignResult.goalPercent);

  const formattedRaised = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(campaignResult.totalRaised);

  const publisherName = campaignResult.publishedByName || campaign.creatorName;

  const authorInitials = publisherName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0))
    .join('')
    .toUpperCase();

  const coverUrl = campaign.coverImageUrl ? getMediaUrl(campaign.coverImageUrl) : null;

  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full">
          🚀 Campaign Completed
        </span>
        {campaign.categories && campaign.categories.length > 0 && (
          <span className="inline-flex items-center bg-gray-100 text-gray-700 text-xs font-medium px-2.5 py-1 rounded-full">
            {campaign.categories[0]?.name}
          </span>
        )}
        {closedDate && (
          <span className="inline-flex items-center gap-1 text-xs text-gray-500">
            <Calendar className="h-3.5 w-3.5" />
            Closed {closedDate}
          </span>
        )}
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 leading-tight mb-4">
        🎉 Final Report — {campaign.title}
      </h1>

      <div className="flex items-center gap-3 mb-6">
        <div className="h-9 w-9 rounded-full bg-emerald-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
          {authorInitials}
        </div>
        <div>
          <p className="text-sm font-semibold text-gray-900">{publisherName}</p>
          {publishedDate && (
            <p className="text-xs text-gray-500">Published the final report · {publishedDate}</p>
          )}
        </div>
      </div>

      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-gray-100 shadow-md">
        {coverUrl ? (
          <img src={coverUrl} alt={campaign.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-emerald-400 to-teal-600" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-6 flex items-end justify-between">
          <div>
            <p className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-1">
              Total Raised
            </p>
            <p className="text-white text-3xl font-extrabold">{formattedRaised}</p>
          </div>
          <span className="bg-white/20 backdrop-blur-sm text-white text-sm font-bold px-4 py-1.5 rounded-full border border-white/30">
            {goalPct}% of goal
          </span>
        </div>
      </div>
    </div>
  );
}

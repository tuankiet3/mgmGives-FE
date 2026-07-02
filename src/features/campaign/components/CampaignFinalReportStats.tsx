import { CircleDollarSign, Heart, Target, Users } from 'lucide-react';
import type { CampaignResponse } from '@/features/campaign/types';
import type { CampaignResult } from '@/features/campaign/types/finalPost';

interface CampaignFinalReportStatsProps {
  campaign: CampaignResponse;
  campaignResult: CampaignResult;
}

export function CampaignFinalReportStats({
  campaign,
  campaignResult,
}: CampaignFinalReportStatsProps) {
  const target = campaign.target ?? 0;
  const goalPct =
    target > 0
      ? Math.min(100, Math.round((campaignResult.totalRaised / target) * 100))
      : Math.round(campaignResult.goalPercent);

  const formattedRaised = new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(campaignResult.totalRaised);

  const stats = [
    {
      icon: <CircleDollarSign className="h-6 w-6 text-emerald-600" />,
      bg: 'bg-emerald-50',
      value: formattedRaised,
      label: 'Raised',
    },
    {
      icon: <Heart className="h-6 w-6 text-blue-500" />,
      bg: 'bg-blue-50',
      value: String(campaignResult.donorCount),
      label: 'Donors',
    },
    {
      icon: <Users className="h-6 w-6 text-amber-500" />,
      bg: 'bg-amber-50',
      value: String(campaignResult.volunteerCount),
      label: 'Volunteers',
    },
    {
      icon: <Target className="h-6 w-6 text-emerald-600" />,
      bg: 'bg-emerald-50',
      value: `${goalPct}%`,
      label: 'Goal reached',
    },
  ];

  return (
    <section className="mb-8">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Impact at a glance</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col items-start gap-3"
          >
            <div className={`${stat.bg} p-2 rounded-xl`}>{stat.icon}</div>
            <div>
              <p className="text-xl font-extrabold text-gray-900 leading-tight">{stat.value}</p>
              <p className="text-xs text-gray-500 mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

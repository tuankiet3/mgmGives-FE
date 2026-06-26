import { Clock } from 'lucide-react';
import type { CampaignResponse } from '@/features/campaign/types';

interface CampaignDetailAboutProps {
  campaign: CampaignResponse;
}

export function CampaignDetailAbout({ campaign }: CampaignDetailAboutProps) {
  const startDate = new Date(campaign.startDate || campaign.createdAt);
  const endDate = new Date(campaign.endDate || Date.now() + 86400000 * 30);
  const timeStr = `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold text-gray-900 mb-4">About this campaign</h2>
      <p className="text-gray-600 mb-6 leading-relaxed">
        {campaign.description ||
          'Warm jackets, blankets, and shoes for children in the northern highlands before winter arrives.'}
      </p>
      <div className="bg-gray-50 rounded-xl p-4">
        <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-1">
          Timeline
        </span>
        <span className="text-gray-900 font-medium flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" /> {timeStr}
        </span>
      </div>
    </section>
  );
}

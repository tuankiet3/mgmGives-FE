import { ShieldCheck } from 'lucide-react';
import type { CampaignResponse } from '@/features/campaign/types';

interface CampaignDetailHeaderProps {
  campaign: CampaignResponse;
}

export function CampaignDetailHeader({ campaign }: CampaignDetailHeaderProps) {
  return (
    <div className="relative rounded-2xl overflow-hidden h-[400px] mb-8 bg-gray-200">
      <img
        src={
          campaign.medias?.[0]?.url ||
          campaign.coverUrl ||
          campaign.coverImage ||
          'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1600&q=80'
        }
        alt={campaign.title}
        className="w-full h-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col justify-end p-8">
        <div className="flex items-center gap-3 mb-4">
          {campaign.categories && campaign.categories.length > 0 ? (
            campaign.categories.map((cat) => (
              <span
                key={cat.id}
                className="bg-white/20 backdrop-blur-md text-white text-xs font-semibold px-3 py-1 rounded-full"
              >
                {cat.name}
              </span>
            ))
          ) : (
            <span className="bg-white/20 backdrop-blur-md text-white text-xs font-semibold px-3 py-1 rounded-full">
              {campaign.categoryName || 'Community'}
            </span>
          )}
          <span className="bg-green-500 text-white text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> Verified by mgm
          </span>
        </div>
        <h1 className="text-4xl font-bold text-white mb-2">{campaign.title}</h1>
        <p className="text-gray-200 text-lg">
          Organized by{' '}
          {campaign.creatorName ||
            ((campaign as unknown as Record<string, unknown>).organizerName as string) ||
            'mgm Cares Team'}
        </p>
      </div>
    </div>
  );
}

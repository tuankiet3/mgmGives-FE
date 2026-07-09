import DOMPurify from 'dompurify';
import type { CampaignResponse } from '@/features/campaign/types';

interface CampaignDetailAboutProps {
  campaign: CampaignResponse;
}

export function CampaignDetailAbout({ campaign }: CampaignDetailAboutProps) {
  return (
    <div className="space-y-6">
      <div
        className="text-gray-600 leading-relaxed prose prose-sm max-w-none prose-headings:font-display prose-headings:font-bold wrap-anywhere"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Need to render HTML descriptions
        dangerouslySetInnerHTML={{
          __html: DOMPurify.sanitize(campaign.description || ''),
        }}
      />
    </div>
  );
}

import type { CampaignMedia, CampaignResponse } from '../types';
import type { CampaignResult } from '../types/finalPost';

export interface FinalReportFundingSummary {
  goalPercent: number;
  barWidthPercent: number;
  raisedAmount: number;
}

export const getFinalReportFundingSummary = (
  campaignResult: CampaignResult,
): FinalReportFundingSummary => {
  const goalPercent = Math.round(campaignResult.goalPercent);

  return {
    goalPercent,
    barWidthPercent: Math.max(0, Math.min(100, goalPercent)),
    raisedAmount: campaignResult.finalAmountRaised ?? campaignResult.totalRaised,
  };
};

export const getFinalReportPublisherName = (
  campaign: CampaignResponse,
  campaignResult: CampaignResult,
) => campaignResult.publishedByName || campaign.creatorName;

export const getAuthorInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase();

export const getFinalReportGalleryMedia = (campaignResult: CampaignResult): CampaignMedia[] =>
  (campaignResult.media ?? []).filter((media) => !media.isCover && !!media.url);

export const canManageFinalReport = (campaign: CampaignResponse | undefined) =>
  campaign?.roleInCampaign === 'CAMPAIGN_ADMIN' || !!campaign?.campaignAdmin;

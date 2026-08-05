import type { CampaignResponse } from '../types';
import type { CampaignResult } from '../types/finalPost';
import { getFinalReportGalleryMedia } from '../utils/finalReport';
import { CampaignFinalReportActions } from './CampaignFinalReportActions';
import { CampaignFinalReportFundUsage } from './CampaignFinalReportFundUsage';
import { CampaignFinalReportGallery } from './CampaignFinalReportGallery';
import {
  CampaignFinalReportNarrative,
  CampaignFinalReportTaskSummary,
} from './CampaignFinalReportNarrative';
import { CampaignFinalReportSupporters } from './CampaignFinalReportSupporters';

interface CampaignFinalReportBodyProps {
  campaign: CampaignResponse;
  campaignResult: CampaignResult;
  isCampaignAdmin: boolean;
}

export function CampaignFinalReportBody({
  campaign,
  campaignResult,
  isCampaignAdmin,
}: CampaignFinalReportBodyProps) {
  return (
    <div className="space-y-6">
      <CampaignFinalReportNarrative campaignResult={campaignResult} />
      <CampaignFinalReportSupporters campaignId={campaign.id} isCampaignAdmin={isCampaignAdmin} />
      <CampaignFinalReportTaskSummary taskSummary={campaignResult.taskSummary} />
      <CampaignFinalReportFundUsage campaignResult={campaignResult} />
      <CampaignFinalReportGallery media={getFinalReportGalleryMedia(campaignResult)} />
      <CampaignFinalReportActions campaign={campaign} />
    </div>
  );
}

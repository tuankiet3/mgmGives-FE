export interface CampaignResult {
  campaignId: number;
  resultSummary: string;
  finalAmountRaised: number | null;
  itemsSummary: string | null;
  acknowledgements: string | null;
  publishedByName: string | null;
  publishedAt: string | null;
  totalRaised: number;
  donorCount: number;
  volunteerCount: number;
  goalPercent: number;
}

export interface CampaignResultRequest {
  resultSummary: string;
  finalAmountRaised?: number | null;
  itemsSummary?: string | null;
  acknowledgements?: string | null;
}

export interface CampaignResultGenerateResponse {
  resultSummary: string;
  itemsSummary: string;
  acknowledgements: string;
}

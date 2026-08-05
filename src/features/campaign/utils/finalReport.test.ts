import { describe, expect, it } from 'vitest';
import type { CampaignResponse } from '../types';
import type { CampaignResult } from '../types/finalPost';
import {
  canManageFinalReport,
  getAuthorInitials,
  getFinalReportFundingSummary,
  getFinalReportGalleryMedia,
  getFinalReportPublisherName,
} from './finalReport';

const result = (overrides: Partial<CampaignResult> = {}): CampaignResult =>
  ({
    finalAmountRaised: null,
    totalRaised: 1_250_000,
    goalPercent: 125.4,
    media: [],
    ...overrides,
  }) as CampaignResult;

const campaign = (overrides: Partial<CampaignResponse> = {}): CampaignResponse =>
  ({ creatorName: 'Campaign Owner', ...overrides }) as CampaignResponse;

describe('final report utilities', () => {
  it('keeps the true overfunding percentage while clamping only the progress bar', () => {
    expect(getFinalReportFundingSummary(result())).toEqual({
      goalPercent: 125,
      barWidthPercent: 100,
      raisedAmount: 1_250_000,
    });
  });

  it('prefers the published final amount and prevents a negative visual width', () => {
    expect(
      getFinalReportFundingSummary(result({ finalAmountRaised: 900_000, goalPercent: -2.4 })),
    ).toEqual({ goalPercent: -2, barWidthPercent: 0, raisedAmount: 900_000 });
  });

  it('resolves publisher presentation consistently', () => {
    expect(
      getFinalReportPublisherName(campaign(), result({ publishedByName: 'Report Author' })),
    ).toBe('Report Author');
    expect(getFinalReportPublisherName(campaign(), result({ publishedByName: null }))).toBe(
      'Campaign Owner',
    );
    expect(getAuthorInitials('  Report   Author Nguyen ')).toBe('RA');
  });

  it('keeps only usable, non-cover report media', () => {
    const gallery = getFinalReportGalleryMedia(
      result({
        media: [
          { id: 1, url: 'cover.jpg', mediaType: 'IMAGE', isCover: true },
          { id: 2, url: '', mediaType: 'IMAGE', isCover: false },
          { id: 3, url: 'moment.jpg', mediaType: 'IMAGE', isCover: false },
        ],
      }),
    );

    expect(gallery.map((media) => media.id)).toEqual([3]);
  });

  it('allows both campaign-team and organization campaign admins to manage the report', () => {
    expect(canManageFinalReport(campaign({ roleInCampaign: 'CAMPAIGN_ADMIN' }))).toBe(true);
    expect(canManageFinalReport(campaign({ campaignAdmin: true }))).toBe(true);
    expect(
      canManageFinalReport(campaign({ roleInCampaign: 'VOLUNTEER', campaignAdmin: false })),
    ).toBe(false);
    expect(canManageFinalReport(undefined)).toBe(false);
  });
});

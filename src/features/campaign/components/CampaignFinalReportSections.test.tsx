import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { CampaignResult } from '../types/finalPost';
import { CampaignFinalReportFundUsage } from './CampaignFinalReportFundUsage';
import { CampaignFinalReportGallery } from './CampaignFinalReportGallery';
import {
  CampaignFinalReportNarrative,
  CampaignFinalReportTaskSummary,
} from './CampaignFinalReportNarrative';

vi.mock('@/shared/components/ui/Fancybox', () => ({
  Fancybox: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

const result = (overrides: Partial<CampaignResult> = {}): CampaignResult =>
  ({
    resultSummary: '',
    itemsSummary: null,
    acknowledgements: null,
    taskSummary: null,
    spendingItems: [],
    totalSpent: 0,
    remainingFunds: 0,
    ...overrides,
  }) as CampaignResult;

describe('CampaignFinalReport narrative sections', () => {
  it('sanitizes the rich summary and renders optional narrative cards', () => {
    const { container } = render(
      <CampaignFinalReportNarrative
        campaignResult={result({
          resultSummary: '<h3>Results delivered</h3><script>alert("unsafe")</script>',
          itemsSummary: '40 boxes of books',
          acknowledgements: 'Thank you to every supporter.',
        })}
      />,
    );

    expect(screen.getByText('Results delivered')).toBeInTheDocument();
    expect(screen.getByText('Goods & Items')).toBeInTheDocument();
    expect(screen.getByText('Acknowledgements')).toBeInTheDocument();
    expect(container.querySelector('script')).not.toBeInTheDocument();
  });

  it('renders task work only when a task summary exists', () => {
    const { rerender } = render(<CampaignFinalReportTaskSummary taskSummary={null} />);
    expect(screen.queryByText('Task & Volunteer Work')).not.toBeInTheDocument();

    rerender(<CampaignFinalReportTaskSummary taskSummary="Packed and delivered all supplies." />);
    expect(screen.getByText('Task & Volunteer Work')).toBeInTheDocument();
    expect(screen.getByText('Packed and delivered all supplies.')).toBeInTheDocument();
  });
});

describe('CampaignFinalReportFundUsage', () => {
  it('hides empty spending and highlights a negative remaining balance', () => {
    const { container, rerender } = render(
      <CampaignFinalReportFundUsage campaignResult={result()} />,
    );
    expect(container).toBeEmptyDOMElement();

    rerender(
      <CampaignFinalReportFundUsage
        campaignResult={result({
          totalSpent: 1_100_000,
          remainingFunds: -100_000,
          spendingItems: [
            {
              id: 9,
              campaignId: 2,
              amount: 1_100_000,
              description: 'Purchased school supplies',
              spentAt: '2026-08-04T00:00:00Z',
              createdBy: null,
              photos: [],
              createdAt: '2026-08-04T00:00:00Z',
              updatedAt: null,
            },
          ],
        })}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Fund Usage' })).toBeInTheDocument();
    expect(screen.getByText('Purchased school supplies')).toBeInTheDocument();
    expect(screen.getByText('-100.000 VND')).toHaveClass('text-red-600');
  });
});

describe('CampaignFinalReportGallery', () => {
  it('renders image, video, and PDF media with their matching controls', () => {
    const { container } = render(
      <CampaignFinalReportGallery
        media={[
          {
            id: 1,
            url: 'https://cdn.example.test/moment.jpg',
            mediaType: 'IMAGE',
            isCover: false,
          },
          {
            id: 2,
            url: 'https://cdn.example.test/field.mp4',
            mediaType: 'VIDEO',
            isCover: false,
          },
          {
            id: 3,
            url: 'https://cdn.example.test/report.pdf',
            mediaType: 'DOCUMENT',
            isCover: false,
          },
        ]}
      />,
    );

    expect(screen.getByAltText('Field moment')).toHaveAttribute(
      'src',
      'https://cdn.example.test/moment.jpg',
    );
    expect(container.querySelector('video')).toHaveAttribute(
      'src',
      'https://cdn.example.test/field.mp4',
    );
    expect(screen.getByRole('link', { name: 'View PDF' })).toHaveAttribute(
      'href',
      'https://cdn.example.test/report.pdf',
    );
  });
});

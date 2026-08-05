import { Wallet } from 'lucide-react';
import { Fancybox } from '@/shared/components/ui/Fancybox';
import { formatCurrency } from '@/shared/utils/currency';
import { formatDate } from '@/shared/utils/format';
import { getMediaUrl } from '@/shared/utils/media';
import type { CampaignResult } from '../types/finalPost';

interface CampaignFinalReportFundUsageProps {
  campaignResult: CampaignResult;
}

export function CampaignFinalReportFundUsage({
  campaignResult,
}: CampaignFinalReportFundUsageProps) {
  if (campaignResult.spendingItems.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="h-5 w-5 text-gray-700" />
        <h2 className="text-lg font-bold text-gray-900">Fund Usage</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Total Spent</p>
          <p className="mt-1 text-lg font-bold text-gray-900">
            {formatCurrency(campaignResult.totalSpent)}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            Remaining Funds
          </p>
          <p
            className={`mt-1 text-lg font-bold ${campaignResult.remainingFunds < 0 ? 'text-red-600' : 'text-gray-900'}`}
          >
            {formatCurrency(campaignResult.remainingFunds)}
          </p>
        </div>
      </div>
      <ul className="space-y-3">
        {campaignResult.spendingItems.map((item) => (
          <li
            key={item.id}
            className="flex items-start justify-between gap-4 rounded-2xl border border-gray-100 p-4"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                {item.description}
              </p>
              <p className="mt-1 text-xs text-gray-400">{formatDate(item.spentAt)}</p>
              {item.photos.length > 0 && (
                <Fancybox options={{ Carousel: { infinite: false } }}>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {item.photos.map((photo) => (
                      <a
                        key={photo.id}
                        href={getMediaUrl(photo.url)}
                        data-fancybox={`spending-${item.id}`}
                        className="block h-14 w-14 cursor-zoom-in"
                      >
                        <img
                          src={getMediaUrl(photo.url)}
                          alt="Spending proof"
                          className="h-14 w-14 rounded-lg border border-gray-100 object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </Fancybox>
              )}
            </div>
            <span className="shrink-0 text-sm font-bold text-gray-900">
              {formatCurrency(item.amount)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

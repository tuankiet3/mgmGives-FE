import type { CampaignResponse } from '@/features/campaign/types';
import type { DonationResponseData } from '@/features/donations/types/types';
import { formatCurrency } from '@/shared/utils/currency';

interface CampaignDetailProgressProps {
  campaign: CampaignResponse;
  donations: DonationResponseData[];
}

export function CampaignDetailProgress({ campaign, donations }: CampaignDetailProgressProps) {
  const confirmedRaisedAmount = donations.reduce((total, donation) => {
    if (donation.type !== 'MONEY' || donation.status !== 'CONFIRMED') {
      return total;
    }

    return total + (donation.amount || 0);
  }, 0);
  const goalAmount = campaign.goalAmount || campaign.targetAmount || campaign.target || 1;
  const rawPercent = (confirmedRaisedAmount / goalAmount) * 100;

  const progressPercent =
    rawPercent > 0 && rawPercent < 0.01 ? '0.01' : Math.min(100, rawPercent).toFixed(2);

  return (
    <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Progress</h2>
      <div className="flex justify-between items-end mb-2">
        <div>
          <span className="text-3xl font-bold text-green-600">
            {formatCurrency(confirmedRaisedAmount)}
          </span>
          <p className="text-gray-500 text-sm mt-1">
            raised of{' '}
            {formatCurrency(campaign.goalAmount || campaign.targetAmount || campaign.target || 0)}{' '}
            goal
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-gray-900">{progressPercent}%</span>
          <p className="text-gray-500 text-sm">funded</p>
        </div>
      </div>
      <div className="w-full bg-gray-100 rounded-full h-3 mt-4 overflow-hidden">
        <div
          className="bg-primary h-3 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${progressPercent}%` }}
        ></div>
      </div>
    </section>
  );
}

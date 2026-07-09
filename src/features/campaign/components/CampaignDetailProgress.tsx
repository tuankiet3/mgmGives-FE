import type { CampaignResponse } from '@/features/campaign/types';
import type { DonationResponseData } from '@/features/donations/types/types';
import { formatCurrency } from '@/shared/utils/currency';

interface CampaignDetailProgressProps {
  campaign: CampaignResponse;
  donations: DonationResponseData[];
}

// ─── Shared logic ────────────────────────────────────────────────────────────

function useProgressValues(campaign: CampaignResponse, donations: DonationResponseData[]) {
  const isMasked = donations.some(
    (d) => d.type === 'MONEY' && d.status === 'SUCCESSFUL' && d.amount == null,
  );

  const confirmedRaisedAmount = isMasked
    ? campaign.currentRaised || 0
    : donations.reduce((total, donation) => {
        if (donation.type !== 'MONEY' || donation.status !== 'SUCCESSFUL') {
          return total;
        }
        return total + Number(donation.amount || 0);
      }, 0);
  const goalAmount = campaign.target || 1;
  const rawPercent = (confirmedRaisedAmount / goalAmount) * 100;
  const progressPercent =
    rawPercent > 0 && rawPercent < 0.01 ? '0.01' : Math.min(100, rawPercent).toFixed(2);

  return {
    confirmedRaisedAmount,
    goalAmount: campaign.target || 0,
    progressPercent,
  };
}

// ─── Standalone card (kept for backward compat — not used in page anymore) ───

export function CampaignDetailProgress({ campaign, donations }: CampaignDetailProgressProps) {
  const { confirmedRaisedAmount, goalAmount, progressPercent } = useProgressValues(
    campaign,
    donations,
  );

  return (
    <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-xl font-bold text-gray-900 mb-4">Progress</h2>
      <div className="flex justify-between items-end mb-2">
        <div>
          <span className="text-3xl font-bold text-green-600">
            {formatCurrency(confirmedRaisedAmount)}
          </span>
          <p className="text-gray-500 text-sm mt-1">raised of {formatCurrency(goalAmount)} goal</p>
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
        />
      </div>
    </section>
  );
}

// ─── Hero-embedded variant (light text on dark/image background) ──────────────

export function CampaignHeroProgress({ campaign, donations }: CampaignDetailProgressProps) {
  const { confirmedRaisedAmount, goalAmount, progressPercent } = useProgressValues(
    campaign,
    donations,
  );

  return (
    <div className="mt-5">
      {/* Stats row */}
      <div className="flex items-end justify-between mb-2.5 gap-4">
        <div>
          <span className="text-2xl font-bold text-white leading-none">
            {formatCurrency(confirmedRaisedAmount)}
          </span>
          <p className="text-white/70 text-xs mt-0.5">
            raised of{' '}
            <span className="text-white/90 font-semibold">{formatCurrency(goalAmount)}</span> goal
          </p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-xl font-bold text-white leading-none">{progressPercent}%</span>
          <p className="text-white/70 text-xs mt-0.5">funded</p>
        </div>
      </div>

      {/* Progress bar — animates from 0 on mount via CSS */}
      <div className="w-full bg-white/20 rounded-full h-2.5 overflow-hidden backdrop-blur-sm">
        <div
          className="h-2.5 rounded-full bg-gradient-to-r from-emerald-400 to-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.6)]"
          style={{
            width: `${progressPercent}%`,
            animation: 'heroProgressFill 1.2s cubic-bezier(0.4, 0, 0.2, 1) both',
            animationDelay: '0.3s',
          }}
        />
      </div>
    </div>
  );
}

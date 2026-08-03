import type { CampaignResponse } from '@/features/campaign/types';
import type { DonationResponseData } from '@/features/donations/types/types';
import { formatCurrency, formatProgressCurrency } from '@/shared/utils/currency';

interface CampaignDetailProgressProps {
  campaign: CampaignResponse;
  donations: DonationResponseData[];
}

function useProgressValues(campaign: CampaignResponse, donations: DonationResponseData[]) {
  const isMasked = donations.some(
    (donation) =>
      donation.type === 'MONEY' && donation.status === 'SUCCESSFUL' && donation.amount == null,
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
    isGoalReached: campaign.target != null && campaign.target > 0 && rawPercent >= 100,
  };
}

export function CampaignDetailProgress({ campaign, donations }: CampaignDetailProgressProps) {
  const { confirmedRaisedAmount, goalAmount, progressPercent, isGoalReached } = useProgressValues(
    campaign,
    donations,
  );

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
      <h2 className="mb-4 text-xl font-bold text-foreground">Progress</h2>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <span
            className="text-3xl font-bold text-primary tabular-nums"
            title={formatCurrency(confirmedRaisedAmount)}
          >
            {formatProgressCurrency(confirmedRaisedAmount)}
          </span>
          <p className="mt-1 text-sm text-muted-foreground">
            raised of{' '}
            <span title={formatCurrency(goalAmount)}>{formatProgressCurrency(goalAmount)}</span>{' '}
            goal
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-foreground tabular-nums">
            {isGoalReached ? 'Goal reached' : `${progressPercent}%`}
          </span>
          <p className="text-sm text-muted-foreground">funded</p>
        </div>
      </div>
      <ProgressBar progressPercent={progressPercent} isGoalReached={isGoalReached} />
    </section>
  );
}

export function CampaignHeroProgress({ campaign, donations }: CampaignDetailProgressProps) {
  const { confirmedRaisedAmount, goalAmount, progressPercent, isGoalReached } = useProgressValues(
    campaign,
    donations,
  );

  return (
    <div className="mt-6">
      <ProgressBar
        progressPercent={progressPercent}
        isGoalReached={isGoalReached}
        heightClass="h-2.5"
      />
      <div className="mt-3 flex items-center justify-between gap-3 text-sm text-[#102820]">
        <span className="truncate" title={`Raised ${formatCurrency(confirmedRaisedAmount)}`}>
          Raised{' '}
          <strong className="font-semibold text-[#102820]">
            {formatProgressCurrency(confirmedRaisedAmount)}
          </strong>
        </span>
        <span className="truncate text-right" title={`Goal ${formatCurrency(goalAmount)}`}>
          Goal{' '}
          <strong className="font-semibold text-[#102820]">
            {formatProgressCurrency(goalAmount)}
          </strong>
        </span>
      </div>
    </div>
  );
}

function ProgressBar({
  progressPercent,
  isGoalReached,
  heightClass = 'h-1.5',
}: {
  progressPercent: string;
  isGoalReached: boolean;
  heightClass?: string;
}) {
  const percentNum = Number(progressPercent);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    setHasAnimated(false);
    const animationFrame = requestAnimationFrame(() => setHasAnimated(true));
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  const displayedProgress = hasAnimated ? progressPercent : '0';

  return (
    <div className="relative mt-6">
      <div
        className={`absolute bottom-full mb-1 flex flex-col items-center duration-700 ease-out motion-reduce:transition-none ${
          isGoalReached ? 'right-0 transition-[right]' : 'transition-[left]'
        }`}
        style={
          isGoalReached
            ? undefined
            : {
                left: `${displayedProgress}%`,
                transform: 'translateX(-50%)',
              }
        }
      >
        <div
          className={`whitespace-nowrap px-2 py-0.5 text-xs font-semibold shadow-sm transition-transform duration-700 ease-out ${
            isGoalReached
              ? 'rounded-full bg-amber-400 text-amber-950'
              : 'rounded-full bg-blue-600 text-white'
          }`}
        >
          {isGoalReached ? 'Goal reached' : `${progressPercent}%`}
        </div>
        {!isGoalReached && (
          <div className="h-0 w-0 border-x-[5px] border-t-[5px] border-x-transparent border-t-blue-600" />
        )}
      </div>
      <div
        className={`${heightClass} w-full overflow-hidden rounded-full bg-blue-200/90`}
        role="progressbar"
        aria-label="Campaign funding progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentNum}
      >
        <div
          className="h-full rounded-full bg-blue-600 transition-[width] duration-700 ease-out motion-reduce:transition-none"
          style={{ width: `${displayedProgress}%` }}
        />
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';

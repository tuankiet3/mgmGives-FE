import { CalendarDays, Heart, Loader2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { getMediaUrl } from '@/shared/utils/media';
import type { CampaignPriority, CampaignStatus, FollowedCampaignResponse } from '../types';
import { CampaignCard } from './CampaignCard';

interface FollowedCampaignCardProps {
  campaign: FollowedCampaignResponse;
  onUnfollow: (campaignId: number) => void;
  isUnfollowing: boolean;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function FollowedCampaignCard({
  campaign,
  onUnfollow,
  isUnfollowing,
}: FollowedCampaignCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const {
    campaignId,
    title,
    description,
    status,
    priority,
    target,
    currentRaised,
    donorsCount,
    volunteersCount,
    startDate,
    endDate,
    followedAt,
    coverImageUrl,
    categories,
  } = campaign;

  const isEnded = status === 'COMPLETED';

  // Map FollowedCampaignResponse → Campaign shape expected by CampaignCard.
  // coverImage must be a fully-resolved URL (same as mapCampaignResponseToCampaign).
  const mapped = {
    id: String(campaignId),
    title,
    description,
    coverImage: getMediaUrl(coverImageUrl),
    categories: categories || [],
    status: status as CampaignStatus,
    priority: priority as CampaignPriority,
    target,
    currentRaised: currentRaised ?? 0,
    donorsCount: donorsCount ?? 0,
    volunteersCount: volunteersCount ?? 0,
    endDate,
    createdAt: startDate,
  };

  // Custom meta row: date range (left) + followed-at or "Ended" (right)
  const metaSlot = (
    <div className="flex flex-col gap-1.5 text-xs text-muted-foreground font-medium pt-0.5">
      <div className="flex items-center gap-1">
        <CalendarDays className="h-3.5 w-3.5 opacity-70 shrink-0" />
        <span>
          {formatDate(startDate)} – {formatDate(endDate)}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <Heart className="h-3.5 w-3.5 opacity-70 shrink-0" />
        <span>{isEnded ? 'Ended' : `Followed ${formatDate(followedAt)}`}</span>
      </div>
    </div>
  );

  // Shared label for both the action button and the dialog confirm button
  const unfollowButtonContent = isUnfollowing ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
      Unfollowing…
    </>
  ) : (
    <>
      <Trash2 className="h-4 w-4 mr-1.5" />
      Unfollow
    </>
  );

  // Custom action: Unfollow button — opens confirmation dialog first
  const actionSlot = (
    <>
      <Button
        variant="destructive"
        className="flex-1"
        disabled={isUnfollowing}
        onClick={(e) => {
          e.stopPropagation();
          setConfirmOpen(true);
        }}
      >
        {unfollowButtonContent}
      </Button>

      {/* Confirmation dialog — rendered outside the card click area */}
      <Dialog isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Unfollow campaign?">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to unfollow{' '}
          <span className="font-semibold text-gray-900">"{title}"</span>? You can always follow it
          again later.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isUnfollowing}
            onClick={() => {
              onUnfollow(campaignId);
              setConfirmOpen(false);
            }}
          >
            {isUnfollowing ? (
              unfollowButtonContent
            ) : (
              <>
                <Trash2 className="h-4 w-4 mr-1.5" />
                Confirm Unfollow
              </>
            )}
          </Button>
        </div>
      </Dialog>
    </>
  );

  return (
    <CampaignCard
      campaign={mapped}
      metaSlot={metaSlot}
      actionSlot={actionSlot}
      navigationState={{ from: 'followed' }}
    />
  );
}

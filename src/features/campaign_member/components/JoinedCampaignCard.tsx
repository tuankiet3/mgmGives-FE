import { CalendarDays, Hourglass, Loader2, LogOut, UserCheck } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CampaignCard, type CampaignPriority, type CampaignStatus } from '@/features/campaign';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { formatDate, formatLabel } from '@/shared/utils/format';
import { getMediaUrl } from '@/shared/utils/media';
import { useCancelUnjoinRequest } from '../hooks/hooks';
import type { JoinedCampaignResponse } from '../types/types';

interface JoinedCampaignCardProps {
  campaign: JoinedCampaignResponse;
  onLeave: (campaignId: number, options: { onDone: () => void }) => void;
  isLeaving: boolean;
}

export function JoinedCampaignCard({ campaign, onLeave, isLeaving }: JoinedCampaignCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const cancelUnjoinMutation = useCancelUnjoinRequest();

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
    joinedAt,
    role,
    coverImageUrl,
    categories,
    hasPendingUnjoinRequest,
  } = campaign;

  const isEnded = status === 'COMPLETED';
  const isCampaignAdmin = role === 'CAMPAIGN_ADMIN';

  const handleCancelUnjoin = (e: React.MouseEvent) => {
    e.stopPropagation();
    cancelUnjoinMutation.mutate(campaignId, {
      onSuccess: () => toast.success('Unjoin request cancelled'),
      onError: () => toast.error('Failed to cancel unjoin request'),
    });
  };

  // Map JoinedCampaignResponse → Campaign shape expected by CampaignCard.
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

  // Custom meta row: date range (left) + joined-at/role or "Ended" (right)
  const metaSlot = (
    <div className="flex flex-col gap-1.5 text-xs text-white/90 font-medium pt-0.5">
      <div className="flex items-center gap-1">
        <CalendarDays className="h-3.5 w-3.5 opacity-70 shrink-0" />
        <span>
          {formatDate(startDate)} – {formatDate(endDate)}
        </span>
      </div>
      <div className="flex items-center gap-1">
        <UserCheck className="h-3.5 w-3.5 opacity-70 shrink-0" />
        <span>
          {isEnded ? 'Ended' : `Joined ${formatDate(joinedAt)}`} · {formatLabel(role)}
        </span>
      </div>
    </div>
  );

  // Shared label for both the action button and the dialog confirm button
  const leaveButtonContent = isLeaving ? (
    <>
      <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
      Leaving…
    </>
  ) : (
    <>
      <LogOut className="h-4 w-4 mr-1.5" />
      Leave
    </>
  );

  // Custom action: Leave button — opens confirmation dialog first.
  // Campaign admins can't leave, so the button (and its dialog) are omitted entirely
  // rather than shown disabled — `false` also prevents CampaignCard's Donate-button fallback.
  const actionSlot = isCampaignAdmin ? (
    false
  ) : hasPendingUnjoinRequest ? (
    <Button
      variant="outline"
      className="flex-1 border-amber-400 bg-amber-50/70 text-amber-700 hover:bg-amber-100"
      disabled={cancelUnjoinMutation.isPending}
      onClick={handleCancelUnjoin}
    >
      {cancelUnjoinMutation.isPending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
          Cancelling…
        </>
      ) : (
        <>
          <Hourglass className="h-4 w-4 mr-1.5" />
          Pending approval · Cancel
        </>
      )}
    </Button>
  ) : (
    <>
      <Button
        variant="destructive"
        className="flex-1"
        disabled={isLeaving}
        onClick={(e) => {
          e.stopPropagation();
          setConfirmOpen(true);
        }}
      >
        {leaveButtonContent}
      </Button>

      {/* Confirmation dialog — rendered outside the card click area */}
      <Dialog isOpen={confirmOpen} onClose={() => setConfirmOpen(false)} title="Leave campaign?">
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to leave{' '}
          <span className="font-semibold text-gray-900">"{title}"</span>? You will no longer be a
          volunteer for this campaign.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={() => setConfirmOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={isLeaving}
            onClick={() => {
              onLeave(campaignId, { onDone: () => setConfirmOpen(false) });
            }}
          >
            {isLeaving ? (
              leaveButtonContent
            ) : (
              <>
                <LogOut className="h-4 w-4 mr-1.5" />
                Confirm Leave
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
      navigationState={{ from: 'joined' }}
    />
  );
}

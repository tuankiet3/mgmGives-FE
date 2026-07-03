import { useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bookmark,
  Clock,
  Heart,
  MessageSquare,
  Pencil,
  Share2,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import {
  followCampaign,
  joinCampaign,
  unfollowCampaign,
  unjoinCampaign,
} from '@/features/campaign/api';
import { useDeleteCampaignMutation } from '@/features/campaign/hooks/useCampaigns';
import type { ApiResponse, CampaignResponse } from '@/features/campaign/types';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { ROUTES } from '@/shared/constants/routes';

interface CampaignDetailSidebarProps {
  campaign: CampaignResponse;
}

export function CampaignDetailSidebar({ campaign }: CampaignDetailSidebarProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useAuthUser();
  const [isFollowed, setIsFollowed] = useState(campaign.isFollowed || false);
  const [isJoined, setIsJoined] = useState(campaign.isJoined || false);
  const [isToggling, setIsToggling] = useState(false);
  const [isTogglingJoin, setIsTogglingJoin] = useState(false);
  const [showUnfollowConfirm, setShowUnfollowConfirm] = useState(false);
  const [showUnjoinConfirm, setShowUnjoinConfirm] = useState(false);

  const isOwnCampaign = user?.id === campaign.creatorId;
  const isSystemAdmin = user?.role === 'ADMIN';
  const isEditable = campaign.isEditable;
  const isDeletable =
    (isOwnCampaign || isSystemAdmin) &&
    (campaign.status === 'DRAFT' ||
      campaign.status === 'REJECTED' ||
      campaign.status === 'PENDING');

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteCampaignMutation = useDeleteCampaignMutation();

  const handleDeleteConfirm = () => {
    deleteCampaignMutation.mutate(campaign.id, {
      onSuccess: () => {
        toast.success('Campaign deleted successfully!');
        setShowDeleteConfirm(false);
        navigate(isOwnCampaign ? ROUTES.MY_CAMPAIGNS : ROUTES.CAMPAIGNS, { replace: true });
      },
      onError: (err) => {
        toast.error(err.message || 'Failed to delete campaign');
      },
    });
  };

  useEffect(() => {
    if (campaign.isFollowed !== undefined) {
      setIsFollowed(campaign.isFollowed);
    }
    if (campaign.isJoined !== undefined) {
      setIsJoined(campaign.isJoined);
    }
  }, [campaign.isFollowed, campaign.isJoined]);

  const endDate = new Date(campaign.endDate || Date.now() + 86400000 * 30);
  const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const isEnded = daysLeft <= 0 || campaign.status === 'COMPLETED';

  const handleToggleFollow = async () => {
    if (isToggling) return;

    if (isFollowed) {
      setShowUnfollowConfirm(true);
      return;
    }

    setIsToggling(true);
    try {
      await followCampaign(campaign.id);
      setIsFollowed(true);
      queryClient.setQueryData(
        ['campaign', String(campaign.id)],
        (oldData: ApiResponse<CampaignResponse> | undefined) => {
          if (!oldData?.result) return oldData;
          return { ...oldData, result: { ...oldData.result, isFollowed: true } };
        },
      );
      toast.success('Followed campaign');
    } catch (_error) {
      toast.error('Failed to follow campaign');
    } finally {
      setIsToggling(false);
    }
  };

  const handleConfirmUnfollow = async () => {
    setIsToggling(true);
    try {
      await unfollowCampaign(campaign.id);
      setIsFollowed(false);
      queryClient.setQueryData(
        ['campaign', String(campaign.id)],
        (oldData: ApiResponse<CampaignResponse> | undefined) => {
          if (!oldData?.result) return oldData;
          return { ...oldData, result: { ...oldData.result, isFollowed: false } };
        },
      );
      toast.success('Unfollowed campaign');
      setShowUnfollowConfirm(false);
    } catch (_error) {
      toast.error('Failed to unfollow campaign');
    } finally {
      setIsToggling(false);
    }
  };

  const handleToggleJoin = async () => {
    if (isTogglingJoin) return;

    if (isJoined) {
      setShowUnjoinConfirm(true);
      return;
    }

    setIsTogglingJoin(true);
    try {
      await joinCampaign(campaign.id);
      setIsJoined(true);
      setIsFollowed(true);
      queryClient.setQueryData(
        ['campaign', String(campaign.id)],
        (oldData: ApiResponse<CampaignResponse> | undefined) => {
          if (!oldData?.result) return oldData;
          return {
            ...oldData,
            result: {
              ...oldData.result,
              isJoined: true,
              isFollowed: true,
              volunteersCount: (oldData.result.volunteersCount || 0) + 1,
            },
          };
        },
      );
      toast.success('Joined campaign as volunteer');
    } catch (_error) {
      toast.error('Failed to join campaign');
    } finally {
      setIsTogglingJoin(false);
    }
  };

  const handleConfirmUnjoin = async () => {
    setIsTogglingJoin(true);
    try {
      await unjoinCampaign(campaign.id);
      setIsJoined(false);
      queryClient.setQueryData(
        ['campaign', String(campaign.id)],
        (oldData: ApiResponse<CampaignResponse> | undefined) => {
          if (!oldData?.result) return oldData;
          return {
            ...oldData,
            result: {
              ...oldData.result,
              isJoined: false,
              volunteersCount: Math.max(0, (oldData.result.volunteersCount || 0) - 1),
            },
          };
        },
      );
      toast.success('Unjoined campaign volunteer');
      setShowUnjoinConfirm(false);
    } catch (_error) {
      toast.error('Failed to unjoin campaign');
    } finally {
      setIsTogglingJoin(false);
    }
  };

  return (
    <div className="space-y-6 lg:sticky lg:top-0 self-start">
      {/* Campaign Controls Card (including Rejection info if rejected) */}
      {(isEditable || isDeletable || campaign.status === 'REJECTED') && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col gap-3">
          {campaign.status === 'REJECTED' && (
            <div className="flex items-start gap-3 bg-red-50/70 border border-red-100/50 rounded-xl p-3 text-red-700">
              <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div className="space-y-1 w-full">
                <p className="text-sm font-semibold text-red-955">Campaign Rejected</p>
                {campaign.rejectionReason ? (
                  <div className="text-xs text-red-800 leading-relaxed">
                    <span className="font-semibold text-red-900">Feedback: </span>
                    <span className="italic">"{campaign.rejectionReason}"</span>
                  </div>
                ) : (
                  <p className="text-xs text-red-700 italic">No rejection feedback was provided.</p>
                )}
              </div>
            </div>
          )}

          {(isEditable || isDeletable) && (
            <div className="flex gap-2">
              {isEditable && (
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.EDIT_CAMPAIGN.replace(':id', String(campaign.id)))}
                  className="flex-1 bg-primary hover:bg-primary/90 text-white font-semibold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer text-xs"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit / Submit
                </button>
              )}
              {isDeletable && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={deleteCampaignMutation.isPending}
                  className="flex-1 bg-white hover:bg-red-50 text-red-600 border border-red-200 hover:border-red-300 font-semibold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />{' '}
                  {deleteCampaignMutation.isPending ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="grid grid-cols-3 gap-2 mb-6 text-center">
          <div className="bg-blue-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <Heart className="w-5 h-5 text-blue-500 mb-1" />
            <span className="font-bold text-gray-900">{campaign.donorsCount || 0}</span>
            <span className="text-xs text-gray-500">Donors</span>
          </div>
          <div className="bg-green-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <Users className="w-5 h-5 text-green-500 mb-1" />
            <span className="font-bold text-gray-900">{campaign.volunteersCount || 0}</span>
            <span className="text-xs text-gray-500">Volunteers</span>
          </div>
          <div className="bg-orange-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <Clock className="w-5 h-5 text-orange-500 mb-1" />
            <span className="font-bold text-gray-900">{daysLeft}</span>
            <span className="text-xs text-gray-500">Days left</span>
          </div>
        </div>

        {!isEnded && !isOwnCampaign && (
          <button
            type="button"
            onClick={() => navigate(ROUTES.CAMPAIGN_DONATE.replace(':id', String(campaign.id)))}
            className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-4 rounded-xl transition-colors mb-3 flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Heart className="w-5 h-5" /> Support Our Cause
          </button>
        )}
        {!isEnded && !isOwnCampaign && (
          <button
            type="button"
            onClick={handleToggleJoin}
            disabled={isTogglingJoin}
            className={`w-full hover:shadow-md font-medium py-3 px-4 rounded-xl transition-colors mb-3 flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
              isJoined
                ? 'bg-green-50 text-green-700 hover:bg-green-100 border border-green-200'
                : 'bg-white text-black border border-gray-100'
            }`}
          >
            <Users className="w-5 h-5" /> {isJoined ? 'Joined as Volunteer' : 'Join as Volunteer'}
          </button>
        )}
        <div className="flex gap-4 border-t border-gray-100 pt-4">
          {!isOwnCampaign && (
            <button
              type="button"
              onClick={handleToggleFollow}
              disabled={isJoined}
              className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
                isJoined
                  ? 'text-primary opacity-60 cursor-not-allowed'
                  : isFollowed
                    ? 'text-primary cursor-pointer'
                    : 'text-gray-600 hover:text-gray-900 cursor-pointer'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFollowed ? 'fill-current' : ''}`} />
              {isFollowed ? 'Followed' : 'Follow'}
            </button>
          )}
          <button
            type="button"
            className="flex-1 flex items-center justify-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>

      <div className="bg-orange-50 rounded-2xl p-5 border border-orange-100">
        <Heart className="w-5 h-5 text-orange-400 mb-3" />
        <h4 className="font-bold text-gray-900 text-sm mb-1">
          100% of donations go directly to the beneficiaries.
        </h4>
        <p className="text-xs text-gray-600">mgm-tp covers all platform & transaction fees.</p>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-gray-100 flex gap-4 items-start shadow-sm cursor-pointer hover:border-gray-200 transition-colors">
        <MessageSquare className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
        <p className="text-sm text-gray-600">Have questions? Contact the campaign organizer.</p>
      </div>

      <Dialog
        isOpen={showUnfollowConfirm}
        onClose={() => setShowUnfollowConfirm(false)}
        title="Unfollow Campaign"
      >
        <div className="mt-2 text-sm text-gray-500">
          Are you sure you want to unfollow this campaign? You will no longer receive updates about
          it.
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setShowUnfollowConfirm(false)}
            disabled={isToggling}
          >
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirmUnfollow} disabled={isToggling}>
            Unfollow
          </Button>
        </div>
      </Dialog>

      <Dialog
        isOpen={showUnjoinConfirm}
        onClose={() => setShowUnjoinConfirm(false)}
        title="Unjoin Volunteer"
      >
        <div className="mt-2 text-sm text-gray-500">
          Are you sure you want to unjoin as a volunteer for this campaign?
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setShowUnjoinConfirm(false)}
            disabled={isTogglingJoin}
          >
            Cancel
          </Button>
          <Button variant="destructive" onClick={handleConfirmUnjoin} disabled={isTogglingJoin}>
            Unjoin
          </Button>
        </div>
      </Dialog>

      <Dialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        title="Delete Campaign"
      >
        <div className="mt-2 text-sm text-gray-500">
          Are you sure you want to delete the campaign{' '}
          <span className="font-semibold text-gray-900">"{campaign.title}"</span>? This action
          cannot be undone.
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setShowDeleteConfirm(false)}
            disabled={deleteCampaignMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeleteConfirm}
            disabled={deleteCampaignMutation.isPending}
          >
            {deleteCampaignMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

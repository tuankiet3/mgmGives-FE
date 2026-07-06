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
    <div className="space-y-6 sticky top-24">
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

      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_12px_38px_rgba(0,0,0,0.03)] border border-gray-100/70">
        <div className="grid grid-cols-3 gap-2.5 mb-6 text-center">
          <div className="bg-rose-50/45 rounded-2xl p-3 flex flex-col items-center justify-center border border-rose-100/30 transition-all duration-300 hover:bg-rose-50/70">
            <Heart className="w-5 h-5 text-rose-500 mb-1.5 transition-transform duration-300 hover:scale-110" />
            <span className="font-bold text-gray-900 text-base">{campaign.donorsCount || 0}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 mt-0.5">
              Donors
            </span>
          </div>
          <div className="bg-emerald-50/45 rounded-2xl p-3 flex flex-col items-center justify-center border border-emerald-100/30 transition-all duration-300 hover:bg-emerald-50/70">
            <Users className="w-5 h-5 text-emerald-500 mb-1.5 transition-transform duration-300 hover:scale-110" />
            <span className="font-bold text-gray-900 text-base">
              {campaign.volunteersCount || 0}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 mt-0.5">
              Volunteers
            </span>
          </div>
          <div className="bg-amber-50/45 rounded-2xl p-3 flex flex-col items-center justify-center border border-amber-100/30 transition-all duration-300 hover:bg-amber-50/70">
            <Clock className="w-5 h-5 text-amber-500 mb-1.5 transition-transform duration-300 hover:scale-110" />
            <span className="font-bold text-gray-900 text-base">{daysLeft}</span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 mt-0.5">
              Days left
            </span>
          </div>
        </div>

        {!isEnded && !isOwnCampaign && (
          <button
            type="button"
            onClick={() => navigate(ROUTES.CAMPAIGN_DONATE.replace(':id', String(campaign.id)))}
            className="w-full bg-gradient-to-r from-primary to-blue-600 hover:from-primary/90 hover:to-blue-500 active:scale-[0.97] text-white font-bold py-3.5 px-4 rounded-2xl transition-all duration-300 mb-3 flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(37,99,235,0.2)] hover:shadow-[0_8px_24px_rgba(37,99,235,0.3)] cursor-pointer"
          >
            <Heart className="w-5 h-5 fill-current" /> Support Our Cause
          </button>
        )}
        {!isEnded && !isOwnCampaign && (
          <button
            type="button"
            onClick={handleToggleJoin}
            disabled={isTogglingJoin}
            className={`w-full font-semibold py-3 px-4 rounded-2xl transition-all duration-300 mb-3 flex items-center justify-center gap-2 border cursor-pointer ${
              isJoined
                ? 'bg-primary/10 text-primary border-primary/25 hover:bg-primary/15'
                : 'bg-white text-primary border-primary/30 hover:border-primary/45 hover:bg-primary/5 hover:shadow-xs'
            }`}
          >
            <Users className="w-5 h-5" /> {isJoined ? 'Joined as Volunteer' : 'Join as Volunteer'}
          </button>
        )}
        <div className="flex gap-4 border-t border-gray-100 pt-4 mt-4">
          {!isOwnCampaign && (
            <button
              type="button"
              onClick={handleToggleFollow}
              disabled={isJoined}
              className={`flex-1 flex items-center justify-center gap-2 text-sm font-semibold transition-all duration-200 cursor-pointer rounded-xl py-2 hover:bg-slate-50 ${
                isJoined
                  ? 'text-primary opacity-60 cursor-not-allowed bg-slate-50/50'
                  : isFollowed
                    ? 'text-primary'
                    : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFollowed ? 'fill-current text-primary' : ''}`} />
              {isFollowed ? 'Followed' : 'Follow'}
            </button>
          )}
          <button
            type="button"
            className="flex-1 flex items-center justify-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-800 hover:bg-slate-50 transition-all duration-200 cursor-pointer rounded-xl py-2"
          >
            <Share2 className="w-4 h-4" /> Share
          </button>
        </div>
      </div>

      <div className="bg-amber-50/45 rounded-3xl p-5 border border-amber-100/70 shadow-xs flex gap-3.5 items-start">
        <Heart className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="font-bold text-gray-900 text-sm mb-1 leading-snug">
            100% of donations go directly to the beneficiaries.
          </h4>
          <p className="text-xs text-gray-500 leading-normal">
            mgm-tp covers all platform & transaction fees.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-gray-100/80 flex gap-4 items-start shadow-[0_4px_20px_rgba(0,0,0,0.01)] cursor-pointer hover:border-gray-200 hover:shadow-xs transition-all duration-300">
        <MessageSquare className="w-5 h-5 text-gray-400 shrink-0 mt-0.5" />
        <p className="text-sm text-gray-600 leading-relaxed font-medium">
          Have questions? Contact the campaign organizer.
        </p>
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

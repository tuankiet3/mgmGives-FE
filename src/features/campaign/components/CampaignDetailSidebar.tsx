import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Bookmark,
  ClipboardList,
  Clock,
  FileText,
  Flag,
  Heart,
  MessageSquare,
  Pencil,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AnnouncementShareDialog } from '@/features/announcement/components/AnnouncementShareDialog';
import { useAuthUser } from '@/features/auth/hooks';
import {
  followCampaign,
  joinCampaign,
  unfollowCampaign,
  unjoinCampaign,
} from '@/features/campaign/api';
import { campaignQueryKeys } from '@/features/campaign/constants/queryKeys';
import {
  useDeleteCampaignMutation,
  useEndCampaignMutation,
} from '@/features/campaign/hooks/useCampaigns';
import { followedCampaignsQueryKey } from '@/features/campaign/hooks/useFollowedCampaigns';
import type { ApiResponse, CampaignResponse } from '@/features/campaign/types';
import { getCampaignDonations } from '@/features/donations/api';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { ROUTES } from '@/shared/constants/routes';

const ACTION_BUTTON_BASE =
  'flex-1 font-semibold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-xs';

interface CampaignDetailSidebarProps {
  campaign: CampaignResponse;
  onPostReport?: () => void;
}

export function CampaignDetailSidebar({ campaign, onPostReport }: CampaignDetailSidebarProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useAuthUser();
  const [isFollowed, setIsFollowed] = useState(campaign.isFollowed || false);
  const [isJoined, setIsJoined] = useState(campaign.isJoined || false);
  const [isToggling, setIsToggling] = useState(false);
  const [isTogglingJoin, setIsTogglingJoin] = useState(false);
  const [showUnfollowConfirm, setShowUnfollowConfirm] = useState(false);
  const [showUnjoinConfirm, setShowUnjoinConfirm] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const isOwnCampaign = user?.id === campaign.creatorId;
  const isSystemAdmin = user?.role === 'ADMIN';
  const isCampaignCreator = campaign.creatorId && user?.id === campaign.creatorId;
  const isCampaignMemberAdmin = campaign.roleInCampaign === 'CAMPAIGN_ADMIN';
  const isCampaignAdmin =
    isSystemAdmin || !!isCampaignCreator || isCampaignMemberAdmin || !!campaign.campaignAdmin;

  const { data: pendingDonations = [] } = useQuery({
    queryKey: ['campaignPendingDonations', campaign.id],
    queryFn: async () => {
      const res = await getCampaignDonations(campaign.id);
      if (!res.success) {
        throw new Error(res.message || 'Failed to load donations.');
      }
      return res.result || [];
    },
    select: (donations) => donations.filter((d) => d.status === 'PENDING'),
    enabled: isCampaignAdmin,
  });

  const isEditable = campaign.isEditable;
  const isDeletable =
    (isOwnCampaign || isSystemAdmin) &&
    (campaign.status === 'DRAFT' ||
      campaign.status === 'REJECTED' ||
      campaign.status === 'PENDING');

  const isEndable = campaign.status === 'IN_PROGRESS' && isCampaignAdmin;
  const isPostReportable =
    campaign.status === 'COMPLETED' && !campaign.resultPosted && isCampaignAdmin;

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const deleteCampaignMutation = useDeleteCampaignMutation();

  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const endCampaignMutation = useEndCampaignMutation();

  const handleEndConfirm = () => {
    endCampaignMutation.mutate(campaign.id, {
      onSuccess: () => {
        toast.success('Campaign ended successfully!');
        setShowEndConfirm(false);
        queryClient.invalidateQueries({ queryKey: campaignQueryKeys.all });
        queryClient.invalidateQueries({ queryKey: campaignQueryKeys.lists });
      },
      onError: (err) => {
        toast.error(err.message || 'Failed to end campaign');
      },
    });
  };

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
        campaignQueryKeys.detail(String(campaign.id)),
        (oldData: ApiResponse<CampaignResponse> | undefined) => {
          if (!oldData?.result) return oldData;
          return { ...oldData, result: { ...oldData.result, isFollowed: true } };
        },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: campaignQueryKeys.lists }),
        queryClient.invalidateQueries({ queryKey: followedCampaignsQueryKey }),
      ]);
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
        campaignQueryKeys.detail(String(campaign.id)),
        (oldData: ApiResponse<CampaignResponse> | undefined) => {
          if (!oldData?.result) return oldData;
          return { ...oldData, result: { ...oldData.result, isFollowed: false } };
        },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: campaignQueryKeys.lists }),
        queryClient.invalidateQueries({ queryKey: followedCampaignsQueryKey }),
      ]);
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
        campaignQueryKeys.detail(String(campaign.id)),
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: campaignQueryKeys.lists }),
        queryClient.invalidateQueries({ queryKey: followedCampaignsQueryKey }),
      ]);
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
        campaignQueryKeys.detail(String(campaign.id)),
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
      {(isEditable ||
        isDeletable ||
        isEndable ||
        isPostReportable ||
        campaign.status === 'REJECTED' ||
        isCampaignAdmin ||
        isJoined) && (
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

          {(isEditable || isDeletable || isEndable || isPostReportable) && (
            <div className="flex gap-2">
              {isPostReportable && (
                <button
                  type="button"
                  onClick={onPostReport}
                  className={`${ACTION_BUTTON_BASE} bg-white hover:bg-blue-50 text-blue-600 border border-blue-200 hover:border-blue-300`}
                >
                  <FileText className="w-3.5 h-3.5" /> Post Report
                </button>
              )}
              {isEndable && (
                <button
                  type="button"
                  onClick={() => setShowEndConfirm(true)}
                  disabled={endCampaignMutation.isPending}
                  className={`${ACTION_BUTTON_BASE} bg-white hover:bg-orange-50 text-orange-600 border border-orange-200 hover:border-orange-300`}
                >
                  <Flag className="w-3.5 h-3.5" />{' '}
                  {endCampaignMutation.isPending ? 'Ending...' : 'End Campaign'}
                </button>
              )}
              {isEditable && (
                <button
                  type="button"
                  onClick={() => navigate(ROUTES.EDIT_CAMPAIGN.replace(':id', String(campaign.id)))}
                  className={`${ACTION_BUTTON_BASE} bg-primary hover:bg-primary/90 text-white`}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit / Submit
                </button>
              )}
              {isDeletable && (
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={deleteCampaignMutation.isPending}
                  className={`${ACTION_BUTTON_BASE} bg-white hover:bg-red-50 text-red-600 border border-red-200 hover:border-red-300`}
                >
                  <Trash2 className="w-3.5 h-3.5" />{' '}
                  {deleteCampaignMutation.isPending ? 'Deleting...' : 'Delete'}
                </button>
              )}
            </div>
          )}

          {(isCampaignAdmin || isJoined) && (
            <button
              type="button"
              onClick={() =>
                navigate(ROUTES.CAMPAIGN_TASKS.replace(':campaignId', String(campaign.id)))
              }
              className="w-full bg-primary/10 hover:bg-primary/20 text-primary font-bold py-2.5 px-3 rounded-xl border border-primary/25 hover:border-primary/40 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-xs shadow-sm hover:shadow-md active:scale-[0.97]"
            >
              <ClipboardList className="w-4 h-4 text-primary shrink-0" /> Task Board
            </button>
          )}
        </div>
      )}

      {isCampaignAdmin && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col gap-4">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
              <ShieldCheck className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Campaign Admin Console</h3>
              <p className="text-[10px] text-gray-400 font-medium font-sans">
                Verify transfers & manage campaign
              </p>
            </div>
          </div>

          <div className="flex justify-between items-center bg-slate-50/75 border border-slate-100 rounded-xl p-3.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-gray-500 font-medium">Pending Manual QR</span>
              <span className="text-lg font-extrabold text-gray-900">
                {pendingDonations.length} transfers
              </span>
            </div>
            {pendingDonations.length > 0 && (
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate(ROUTES.CAMPAIGN_APPROVALS.replace(':id', String(campaign.id)))}
            className="w-full bg-primary hover:bg-primary/90 text-white font-semibold py-2.5 px-4 rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 text-xs cursor-pointer"
          >
            <ShieldCheck className="h-4 w-4" />
            Review Approvals
          </button>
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

        {campaign.acceptsMoney && (
          <div className="mb-4 p-3.5 bg-slate-50/50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
              Donation methods
            </span>
            <div className="flex gap-1.5 font-bold">
              {(campaign.donationMethod === 'PAYOS' || campaign.donationMethod === 'HYBRID') && (
                <span className="px-2.5 py-1 bg-blue-50 text-blue-750 border border-blue-100 rounded-lg">
                  PayOS Gateway
                </span>
              )}
              {(campaign.donationMethod === 'MANUAL_QR' ||
                campaign.donationMethod === 'HYBRID') && (
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-750 border border-emerald-100 rounded-lg">
                  Manual QR Transfer
                </span>
              )}
            </div>
          </div>
        )}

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
            onClick={() => setIsShareOpen(true)}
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

      <ConfirmDialog
        isOpen={showUnfollowConfirm}
        onClose={() => setShowUnfollowConfirm(false)}
        onConfirm={handleConfirmUnfollow}
        title="Unfollow Campaign"
        confirmLabel="Unfollow"
        isPending={isToggling}
      >
        Are you sure you want to unfollow this campaign? You will no longer receive updates about
        it.
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={showUnjoinConfirm}
        onClose={() => setShowUnjoinConfirm(false)}
        onConfirm={handleConfirmUnjoin}
        title="Unjoin Volunteer"
        confirmLabel="Unjoin"
        isPending={isTogglingJoin}
      >
        Are you sure you want to unjoin as a volunteer for this campaign?
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={showEndConfirm}
        onClose={() => setShowEndConfirm(false)}
        onConfirm={handleEndConfirm}
        title="End Campaign"
        confirmLabel="End Campaign"
        pendingLabel="Ending..."
        isPending={endCampaignMutation.isPending}
      >
        Are you sure you want to end the campaign{' '}
        <span className="font-semibold text-gray-900">"{campaign.title}"</span> now? It will be
        marked as completed, donations and volunteer sign-ups will stop, and this action cannot be
        undone.
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Campaign"
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        isPending={deleteCampaignMutation.isPending}
      >
        Are you sure you want to delete the campaign{' '}
        <span className="font-semibold text-gray-900">"{campaign.title}"</span>? This action cannot
        be undone.
      </ConfirmDialog>

      <AnnouncementShareDialog
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        shareUrl={window.location.href}
        announcementTitle={campaign.title}
        dialogTitle="Share Campaign"
      />
    </div>
  );
}

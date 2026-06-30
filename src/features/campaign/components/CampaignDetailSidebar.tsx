import { useQueryClient } from '@tanstack/react-query';
import { Bookmark, Clock, Heart, MessageSquare, Share2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import { followCampaign, unfollowCampaign } from '@/features/campaign/api';
import type { CampaignResponse } from '@/features/campaign/types';
import { ROUTES } from '@/shared/constants/routes';
import type { ApiResponse } from '@/shared/types';

interface CampaignDetailSidebarProps {
  campaign: CampaignResponse;
}

export function CampaignDetailSidebar({ campaign }: CampaignDetailSidebarProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useAuthUser();
  const [isFollowed, setIsFollowed] = useState(campaign.isFollowed || false);
  const [isToggling, setIsToggling] = useState(false);

  const isOwnCampaign = user?.id === campaign.creatorId;

  useEffect(() => {
    if (campaign.isFollowed !== undefined) {
      setIsFollowed(campaign.isFollowed);
    }
  }, [campaign.isFollowed]);

  const endDate = new Date(campaign.endDate || Date.now() + 86400000 * 30);
  const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  const isEnded = daysLeft <= 0 || campaign.status === 'COMPLETED';

  const handleToggleFollow = async () => {
    if (isToggling) return;
    setIsToggling(true);
    try {
      if (isFollowed) {
        await unfollowCampaign(campaign.id);
        setIsFollowed(false);
        queryClient.setQueryData(
          ['campaign', String(campaign.id)],
          (oldData: ApiResponse<CampaignResponse> | undefined) => {
            if (!oldData?.result) return oldData;
            return { ...oldData, result: { ...oldData.result, isFollowed: false } };
          },
        );
        toast.success('Successfully unfollowed the campaign!');
      } else {
        await followCampaign(campaign.id);
        setIsFollowed(true);
        queryClient.setQueryData(
          ['campaign', String(campaign.id)],
          (oldData: ApiResponse<CampaignResponse> | undefined) => {
            if (!oldData?.result) return oldData;
            return { ...oldData, result: { ...oldData.result, isFollowed: true } };
          },
        );
        toast.success('Successfully followed the campaign!');
      }
    } catch (error: unknown) {
      console.error(error);
      const errorMessage =
        (error as { response?: { data?: { message?: string } } }).response?.data?.message ||
        `Failed to ${isFollowed ? 'unfollow' : 'follow'} the campaign.`;
      toast.error(errorMessage);
    } finally {
      setIsToggling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 top-24">
        <div className="grid grid-cols-3 gap-2 mb-6 text-center">
          <div className="bg-blue-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <Heart className="w-5 h-5 text-blue-500 mb-1" />
            <span className="font-bold text-gray-900">{campaign.donorsCount || 0}</span>
            <span className="text-xs text-gray-500">Donors</span>
          </div>
          <div className="bg-green-50 rounded-xl p-3 flex flex-col items-center justify-center">
            <Users className="w-5 h-5 text-green-500 mb-1" />
            <span className="font-bold text-gray-900">0</span>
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
            <Heart className="w-5 h-5" /> Donate Now
          </button>
        )}
        {!isOwnCampaign && (
          <button
            type="button"
            onClick={handleToggleFollow}
            disabled={isToggling}
            className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${isToggling ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${
              isFollowed ? 'text-primary' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Users className="w-5 h-5" /> Join as Volunteer
          </button>
        )}
        <div className="flex gap-4 border-t border-gray-100 pt-4">
          {!isOwnCampaign && (
            <button
              type="button"
              onClick={handleToggleFollow}
              className={`flex-1 flex items-center justify-center gap-2 text-sm font-medium transition-colors cursor-pointer ${
                isFollowed ? 'text-primary' : 'text-gray-600 hover:text-gray-900'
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
    </div>
  );
}

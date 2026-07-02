import { useQueryClient } from '@tanstack/react-query';
import { ChevronRight, ExternalLink, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { useAuthUser } from '@/features/auth/hooks';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import { donationQueryKeys } from '@/features/donations/constants/queryKeys';
import { Button } from '@/shared/components/ui/Button';
import { ROUTES } from '@/shared/constants/routes';
import NotFoundPage from '@/shared/layouts/NotFoundPage';
import {
  CampaignDetailAbout,
  CampaignDetailGallery,
  CampaignDetailHeader,
  CampaignDetailProgress,
  CampaignDetailSidebar,
  CampaignDetailSupporters,
  CampaignMeetings,
} from '../components';
import { FinalPostEditorDialog } from '../components/FinalPostEditorDialog';
import { useCampaignDetails, useCampaignDonations } from '../hooks';
import { useCampaignResult } from '../hooks/useFinalPost';

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: response, isLoading, error } = useCampaignDetails(id || '');
  const campaign = response?.result;

  const { data: user } = useAuthUser();
  const isSystemAdmin = user?.role === 'ADMIN';
  const isCampaignCreator = campaign?.creatorId && user?.id === campaign.creatorId;
  const isCampaignMemberAdmin = campaign?.roleInCampaign === 'CAMPAIGN_ADMIN';
  const isCampaignAdmin =
    isSystemAdmin || !!isCampaignCreator || isCampaignMemberAdmin || !!campaign?.campaignAdmin;

  const donationsProps = useCampaignDonations(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  const isCompleted = campaign?.status === 'COMPLETED';
  const { data: campaignResult, isLoading: isLoadingFinalPost } = useCampaignResult(
    campaign?.id ?? 0,
    {
      enabled: isCompleted && !!campaign?.id,
    },
  );

  const toastShown = useRef(false);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'success' && !toastShown.current) {
      toastShown.current = true;
      toast.success('Thank you! Your donation was successful.', {
        duration: 5000,
      });
      const campaignIdNum = Number(id);
      queryClient.invalidateQueries({
        queryKey: donationQueryKeys.campaignDonations(campaignIdNum),
      });
      queryClient.invalidateQueries({ queryKey: ['campaign', id] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, id, queryClient, setSearchParams]);

  // Subscribe to real-time update events via WebSocket
  useDashboardSocket(() => {
    const campaignIdNum = Number(id);
    if (campaignIdNum) {
      queryClient.invalidateQueries({
        queryKey: donationQueryKeys.campaignDonations(campaignIdNum),
      });
      queryClient.invalidateQueries({ queryKey: ['campaign', id] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    }
  });

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <NotFoundPage
        title="Campaign Not Found"
        description="The campaign you are looking for does not exist, has been removed, or is temporarily unavailable."
        backTo={ROUTES.CAMPAIGNS}
        backToText="Back to Campaigns"
      />
    );
  }

  const resultPath = ROUTES.CAMPAIGN_RESULT.replace(':id', String(campaign.id));

  return (
    <div className="max-w-6xl mx-auto px-0 py-2">
      <nav className="flex items-center text-sm text-gray-500 mb-6">
        <Link
          to={isCampaignCreator ? ROUTES.MY_CAMPAIGNS : ROUTES.CAMPAIGNS}
          className="hover:text-gray-900 transition-colors"
        >
          {isCampaignCreator ? 'My Campaigns' : 'Campaigns'}
        </Link>
        <ChevronRight className="w-4 h-4 mx-2 text-gray-400" />
        <span className="text-gray-900 font-medium truncate">{campaign.title}</span>
      </nav>

      {/* Final report banner — result exists */}
      {isCompleted && !isLoadingFinalPost && !!campaignResult && (
        <div className="flex items-center justify-between gap-4 bg-emerald-50 border border-emerald-100 rounded-2xl px-5 py-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="text-xl">🎉</span>
            <div>
              <p className="text-sm font-semibold text-emerald-900">Final report is available</p>
              <p className="text-xs text-emerald-700">
                The campaign admin has published the final report for this campaign.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isCampaignAdmin && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditorOpen(true)}
                className="flex items-center gap-1.5 cursor-pointer border-emerald-200 text-emerald-800 hover:bg-emerald-100"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Report
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => navigate(resultPath)}
              className="flex items-center gap-1.5 cursor-pointer bg-emerald-600 hover:bg-emerald-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View Final Report
            </Button>
          </div>
        </div>
      )}

      {/* Admin prompt — no result posted yet */}
      {isCompleted && isCampaignAdmin && !isLoadingFinalPost && campaignResult === null && (
        <div className="flex items-center justify-between gap-4 bg-amber-50 border border-amber-100 rounded-2xl px-5 py-4 mb-6">
          <div className="flex items-center gap-3">
            <span className="text-xl">📋</span>
            <div>
              <p className="text-sm font-semibold text-amber-900">Campaign completed</p>
              <p className="text-xs text-amber-700">
                Post a final report to notify donors, volunteers, and followers.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            onClick={() => setIsEditorOpen(true)}
            className="shrink-0 cursor-pointer bg-amber-600 hover:bg-amber-700"
          >
            Post Final Report
          </Button>
        </div>
      )}

      <CampaignDetailHeader campaign={campaign} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <CampaignDetailAbout campaign={campaign} />

          <CampaignDetailProgress campaign={campaign} donations={donationsProps.donations} />

          <CampaignDetailGallery campaign={campaign} />

          <CampaignMeetings
            campaignId={campaign.id}
            canManageMeetings={isCampaignAdmin}
            campaignName={campaign.title}
          />

          <CampaignDetailSupporters {...donationsProps} isCampaignAdmin={isCampaignAdmin} />
        </div>

        <CampaignDetailSidebar campaign={campaign} />
      </div>

      {isCampaignAdmin && (
        <FinalPostEditorDialog
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          campaign={campaign}
        />
      )}
    </div>
  );
}

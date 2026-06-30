import { ChevronRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { useAuthUser } from '@/features/auth/hooks';
import { ROUTES } from '@/shared/constants/routes';
import NotFoundPage from '@/shared/layouts/NotFoundPage';
import {
  CampaignDetailAbout,
  CampaignDetailGallery,
  CampaignDetailHeader,
  CampaignDetailProgress,
  CampaignDetailSidebar,
  CampaignDetailSupporters,
} from '../components';
import { useCampaignDetails, useCampaignDonations } from '../hooks';

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: response, isLoading, error } = useCampaignDetails(id || '');
  const campaign = response?.result;

  const { data: user } = useAuthUser();
  const isSystemAdmin = user?.role === 'ADMIN';
  const isCampaignCreator = campaign?.creatorId && user?.id === campaign.creatorId;
  const isCampaignAdmin = isSystemAdmin || !!isCampaignCreator;

  const donationsProps = useCampaignDonations(id);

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

      <CampaignDetailHeader campaign={campaign} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <CampaignDetailAbout campaign={campaign} />

          <CampaignDetailProgress campaign={campaign} donations={donationsProps.donations} />

          <CampaignDetailGallery campaign={campaign} />

          <CampaignDetailSupporters {...donationsProps} isCampaignAdmin={isCampaignAdmin} />
        </div>

        <CampaignDetailSidebar campaign={campaign} />
      </div>
    </div>
  );
}

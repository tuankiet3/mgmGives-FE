import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarRange,
  ChevronRight,
  ExternalLink,
  FileText,
  Image,
  Megaphone,
  Pencil,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';

import { CampaignAnnouncements } from '@/features/announcement';
import { useAuthUser } from '@/features/auth/hooks';
import { FinalPostEditorDialog, useCampaignResult } from '@/features/campaign';
import { useDashboardSocket } from '@/features/dashboard/hooks/useDashboardSocket';
import { getMyDonations } from '@/features/donations/api';
import { donationQueryKeys } from '@/features/donations/constants/queryKeys';
import type { DonationResponseData } from '@/features/donations/types/types';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { ROUTES } from '@/shared/constants/routes';
import NotFoundPage from '@/shared/layouts/NotFoundPage';
import { formatDateTime } from '@/shared/utils/format';
import {
  CampaignDetailAbout,
  CampaignDetailGallery,
  CampaignDetailHeader,
  CampaignDetailSidebar,
  CampaignDetailSupporters,
  CampaignMeetings,
} from '../components';
import { useCampaignDetails, useCampaignDonations } from '../hooks';

type CampaignDetailTab = 'details' | 'gallery' | 'announcements' | 'meetings' | 'supporters';

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: response, isLoading, error } = useCampaignDetails(id || '');
  const campaign = response?.result;

  const { data: user } = useAuthUser();
  const isCampaignCreator = campaign?.creatorId && user?.id === campaign.creatorId;
  const isCampaignMemberAdmin = campaign?.roleInCampaign === 'CAMPAIGN_ADMIN';
  const isCampaignAdmin = isCampaignMemberAdmin || !!campaign?.campaignAdmin;
  const canManageAnnouncements = isCampaignAdmin;

  const donationsProps = useCampaignDonations(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CampaignDetailTab>('details');

  const tabs = [
    { id: 'details', label: 'Details', icon: FileText },
    { id: 'gallery', label: 'Gallery', icon: Image },
    { id: 'announcements', label: 'Announcement', icon: Megaphone },
    { id: 'meetings', label: 'Meetings', icon: CalendarRange },
    { id: 'supporters', label: 'Supporters', icon: Users },
  ];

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

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'announcements') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveTab('announcements');
    } else if (tabParam === 'meetings') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveTab('meetings');
    } else if (tabParam === 'supporters') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveTab('supporters');
      donationsProps.setMainTab('LEDGER');
    } else if (tabParam === 'approvals') {
      navigate(`/campaigns/${id}/approvals`, { replace: true });
    }
  }, [searchParams, id, navigate, donationsProps.setMainTab]);

  useEffect(() => {
    const webexResult = searchParams.get('webex');
    if (!webexResult) return;

    if (webexResult === 'success') {
      toast.success('Webex connected successfully.');
    } else if (webexResult === 'error') {
      toast.error(searchParams.get('message') || 'Unable to connect Webex.');
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete('webex');
    nextSearchParams.delete('message');
    setSearchParams(nextSearchParams, { replace: true });
  }, [searchParams, setSearchParams]);

  const rejectedDonationId =
    searchParams.get('rejectedDonationId') || location.state?.rejectedDonationId;
  const [activeRejectedDonation, setActiveRejectedDonation] = useState<DonationResponseData | null>(
    null,
  );

  const { data: myDonationsResp } = useQuery({
    queryKey: ['myDonations'],
    queryFn: getMyDonations,
    enabled: !!user && !!rejectedDonationId,
  });

  const rejectedDonation = myDonationsResp?.result?.find(
    (d) => d.id === Number(rejectedDonationId) && d.status === 'FAILED',
  );

  useEffect(() => {
    if (rejectedDonation) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveRejectedDonation(rejectedDonation);
    }
  }, [rejectedDonation]);

  const closeRejectModal = () => {
    if (searchParams.has('rejectedDonationId')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('rejectedDonationId');
      setSearchParams(newParams, { replace: true });
    }
    if (location.state?.rejectedDonationId) {
      navigate(location.pathname + location.search, {
        replace: true,
        state: { ...location.state, rejectedDonationId: undefined },
      });
    }
    setTimeout(() => {
      setActiveRejectedDonation(null);
    }, 300);
  };

  // Subscribe to real-time update events via WebSocket
  useDashboardSocket(() => {
    const campaignIdNum = Number(id);
    if (campaignIdNum) {
      queryClient.invalidateQueries({
        queryKey: donationQueryKeys.campaignDonations(campaignIdNum),
      });
      queryClient.invalidateQueries({ queryKey: ['campaignPendingDonations', campaignIdNum] });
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

  const handleTabChange = (tabId: CampaignDetailTab) => {
    const nextSearchParams = new URLSearchParams(searchParams);

    if (tabId === 'announcements' || tabId === 'meetings') {
      nextSearchParams.set('tab', tabId);
    } else {
      nextSearchParams.delete('tab');
      nextSearchParams.delete('editAnnouncementId');
    }

    setSearchParams(nextSearchParams, { replace: true });

    if (tabId === 'supporters') {
      donationsProps.setMainTab('LEDGER');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50/60 via-zinc-50/30 to-slate-100/40 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <nav className="flex items-center text-sm text-gray-500 mb-8 bg-white/50 backdrop-blur-xs py-2 px-4 rounded-full border border-gray-100/50 w-fit shadow-[var(--shadow-card)]">
          <Link
            to={isCampaignCreator ? ROUTES.MY_CAMPAIGNS : ROUTES.CAMPAIGNS}
            className="hover:text-primary transition-all duration-200 font-medium"
          >
            {isCampaignCreator ? 'My Campaigns' : 'Campaigns'}
          </Link>
          <ChevronRight className="w-4 h-4 mx-2 text-gray-400" />
          <span className="text-gray-900 font-semibold truncate max-w-[200px] sm:max-w-xs">
            {campaign.title}
          </span>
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

        <CampaignDetailHeader campaign={campaign} donations={donationsProps.donations} />

        <style>{`
        @keyframes tabFadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-tab-fade {
          animation: tabFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        /* Custom scrollbar style inside tab container */
        .scrollbar-thin::-webkit-scrollbar {
          width: 5px;
        }
        .scrollbar-thin::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 9999px;
        }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}</style>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Left main content: Unified Tab Card Container */}
          <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 shadow-[0_12px_38px_rgba(0,0,0,0.03)] border border-gray-100/70 lg:h-[600px] flex flex-col">
            {/* Tab navigation list */}
            <div className="flex border-b border-gray-100 pb-4 mb-6 overflow-x-auto gap-2 scrollbar-none shrink-0">
              {tabs.map((tab) => {
                const TabIcon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      const tabId = tab.id as CampaignDetailTab;
                      setActiveTab(tabId);
                      handleTabChange(tabId);
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-primary/10 text-primary shadow-xs'
                        : 'text-gray-500 hover:text-gray-800 hover:bg-slate-50'
                    }`}
                  >
                    <TabIcon className="w-4.5 h-4.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab content panel - with internal scrollbar */}
            <div
              className="flex-1 overflow-y-auto pr-1 scrollbar-thin animate-tab-fade"
              key={activeTab}
            >
              {activeTab === 'details' && <CampaignDetailAbout campaign={campaign} />}
              {activeTab === 'gallery' && <CampaignDetailGallery campaign={campaign} />}
              {activeTab === 'announcements' && (
                <CampaignAnnouncements
                  campaignId={campaign.id}
                  campaignName={campaign.title}
                  canManage={canManageAnnouncements}
                />
              )}
              {activeTab === 'meetings' && (
                <CampaignMeetings
                  campaignId={campaign.id}
                  canManageMeetings={isCampaignAdmin}
                  campaignName={campaign.title}
                />
              )}
              {activeTab === 'supporters' && (
                <CampaignDetailSupporters
                  {...donationsProps}
                  isCampaignAdmin={isCampaignAdmin}
                  hideTabSelector={true}
                />
              )}
            </div>
          </div>

          {/* Right main sidebar action panel (Sticky top-24 internally) */}
          <div className="lg:col-span-1">
            <CampaignDetailSidebar campaign={campaign} onPostReport={() => setIsEditorOpen(true)} />
          </div>
        </div>

        {/* Standalone Messages Wall Section directly below */}
        <div className="mt-8 bg-white rounded-3xl p-6 sm:p-8 shadow-[0_12px_38px_rgba(0,0,0,0.03)] border border-gray-100/70">
          <CampaignDetailSupporters
            {...donationsProps}
            isCampaignAdmin={isCampaignAdmin}
            hideTabSelector={true}
            mainTab="WALL"
          />
        </div>

        {isCampaignAdmin && (
          <FinalPostEditorDialog
            isOpen={isEditorOpen}
            onClose={() => setIsEditorOpen(false)}
            campaign={campaign}
          />
        )}
      </div>

      {(() => {
        const displayDonation = rejectedDonation || activeRejectedDonation;
        return (
          <Dialog
            isOpen={!!rejectedDonationId}
            onClose={closeRejectModal}
            title="Donation Rejected"
            className="max-w-md"
          >
            <div className="space-y-4 text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-medium text-gray-900">Your donation was rejected</h3>
              <p className="text-sm text-gray-500">
                We're sorry, but the campaign administrator has rejected your recent manual donation
                transfer for <span className="font-semibold text-gray-700">{campaign.title}</span>.
              </p>
              {displayDonation?.rejectReason && (
                <div className="mt-4 p-4 bg-red-50 rounded-lg text-left border border-red-100 space-y-2">
                  <div>
                    <p className="text-sm font-semibold text-red-800 mb-1">Reason from Admin:</p>
                    <p className="text-sm text-red-705">{displayDonation.rejectReason}</p>
                  </div>
                  {displayDonation.confirmedAt && (
                    <div className="pt-2 border-t border-red-200/50 flex justify-between items-center text-[11px] text-red-650 font-medium">
                      <span>Rejected At:</span>
                      <span>{formatDateTime(displayDonation.confirmedAt)}</span>
                    </div>
                  )}
                </div>
              )}
              <div className="mt-6 flex justify-end">
                <Button
                  onClick={closeRejectModal}
                  className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white cursor-pointer px-8 py-2 rounded-xl"
                >
                  Close
                </Button>
              </div>
            </div>
          </Dialog>
        );
      })()}
    </div>
  );
}

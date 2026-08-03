import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import { adminRoutes } from '@/features/admin/router';
import { useAuthUser } from '@/features/auth/hooks';
import { authRoutes } from '@/features/auth/routes';
import GuestRoute from '@/shared/components/GuestRoute';
import ProtectedRoute from '@/shared/components/ProtectedRoute';
import PublicRoute from '@/shared/components/PublicRoute';
import RootNotFoundRedirect from '@/shared/components/RootNotFoundRedirect';
import { ROUTES } from '@/shared/constants/routes';
import AppLayout from '@/shared/layouts/AppLayout';
import NotFoundPage from '@/shared/layouts/NotFoundPage';
import { toSafeInternalPath } from '@/shared/utils/navigation';

const AnnouncementDetailPage = lazy(
  () => import('@/features/announcement/pages/AnnouncementDetailPage'),
);
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage'));
const VerifyEmailSentPage = lazy(() => import('@/features/auth/pages/VerifyEmailSentPage'));
const BrowseCampaignPage = lazy(() => import('@/features/campaign/pages/BrowseCampaignPage'));
const CampaignDetailApprovalsPage = lazy(
  () => import('@/features/campaign/pages/CampaignDetailApprovalsPage'),
);
const CampaignDetailPage = lazy(() => import('@/features/campaign/pages/CampaignDetailPage'));
const CampaignDonationPage = lazy(() => import('@/features/campaign/pages/CampaignDonationPage'));
const CampaignTaskBoardPage = lazy(() => import('@/features/campaign/pages/CampaignTaskBoardPage'));
const CampaignUnjoinRequestsPage = lazy(
  () => import('@/features/campaign/pages/CampaignUnjoinRequestsPage'),
);
const CampaignFinalReportPage = lazy(
  () => import('@/features/campaign/pages/CampaignFinalReportPage'),
);
const CampaignFormPage = lazy(() => import('@/features/campaign/pages/CampaignFormPage'));
const MyCampaignsPage = lazy(() => import('@/features/campaign/pages/MyCampaignsPage'));
const JoinedCampaignsPage = lazy(() =>
  import('@/features/campaign_member/pages/JoinedCampaignsPage').then((module) => ({
    default: module.JoinedCampaignsPage,
  })),
);
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage'));
const MyDonationsPage = lazy(() => import('@/features/donations/pages/MyDonationsPage'));
const LandingPage = lazy(() => import('@/features/landing/pages/LandingPage'));
const ProfilePage = lazy(() => import('@/features/profile/pages/ProfilePage'));
const NotificationsPage = lazy(() => import('@/shared/layouts/NotificationsPage'));
const SettingsPage = lazy(() => import('@/shared/layouts/SettingsPage'));

const AuthAwareLandingPage = () => {
  const { data: user } = useAuthUser();
  const storedRedirect = window.localStorage.getItem('mgmGivesAuthRedirect');
  const safeStoredRedirect = toSafeInternalPath(storedRedirect);

  if (user) {
    if (safeStoredRedirect && user.role !== 'ADMIN') {
      window.localStorage.removeItem('mgmGivesAuthRedirect');
      return <Navigate to={safeStoredRedirect} replace />;
    }
    return <Navigate to={user.role === 'ADMIN' ? ROUTES.ADMIN : ROUTES.DASHBOARD} replace />;
  }

  return <LandingPage />;
};

export const router = createBrowserRouter([
  // Public routes: accessible by anyone
  {
    element: <PublicRoute />,
    children: [
      { path: ROUTES.DEFAULT, element: <AuthAwareLandingPage /> },
      { path: ROUTES.VERIFY_EMAIL, element: <VerifyEmailPage /> },
      { path: ROUTES.VERIFY_EMAIL_SENT, element: <VerifyEmailSentPage /> },
      { path: ROUTES.PUBLIC_CAMPAIGN_DETAIL, element: <CampaignDetailPage publicMode /> },
    ],
  },

  // Guest routes: redirect authenticated users to their home page
  {
    element: <GuestRoute />,
    children: authRoutes,
  },

  // Protected routes: require authentication
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            // Redirect root → /dashboard
            path: '/',
            element: <Navigate to={ROUTES.DASHBOARD} replace />,
          },
          {
            path: ROUTES.DASHBOARD,
            element: <DashboardPage />,
          },
          {
            path: ROUTES.CAMPAIGNS,
            element: <BrowseCampaignPage />,
          },
          {
            path: ROUTES.CAMPAIGN_DETAIL,
            element: <CampaignDetailPage />,
          },
          {
            path: ROUTES.CAMPAIGN_TASKS,
            element: <CampaignTaskBoardPage />,
          },
          {
            path: ROUTES.CAMPAIGN_DONATE,
            element: <CampaignDonationPage />,
          },
          {
            path: ROUTES.CAMPAIGN_APPROVALS,
            element: <CampaignDetailApprovalsPage />,
          },
          {
            path: ROUTES.CAMPAIGN_UNJOIN_REQUESTS,
            element: <CampaignUnjoinRequestsPage />,
          },
          {
            path: ROUTES.CAMPAIGN_RESULT,
            element: <CampaignFinalReportPage />,
          },
          {
            path: ROUTES.CAMPAIGN_ANNOUNCEMENT_DETAIL,
            element: <AnnouncementDetailPage />,
          },
          {
            path: ROUTES.MY_CAMPAIGNS,
            element: <MyCampaignsPage />,
          },
          {
            path: ROUTES.CREATE_CAMPAIGN,
            element: <CampaignFormPage />,
          },
          {
            path: ROUTES.EDIT_CAMPAIGN,
            element: <CampaignFormPage />,
          },
          {
            path: ROUTES.JOINED_CAMPAIGNS,
            element: <JoinedCampaignsPage />,
          },
          {
            path: ROUTES.NOTIFICATIONS,
            element: <NotificationsPage />,
          },
          {
            path: ROUTES.PROFILE,
            element: <ProfilePage />,
          },
          {
            path: ROUTES.SETTINGS,
            element: <SettingsPage />,
          },
          {
            path: ROUTES.INTEGRATION_SETTINGS,
            element: <SettingsPage />,
          },
          {
            path: ROUTES.MY_DONATIONS,
            element: <MyDonationsPage />,
          },
          {
            path: 'not-found',
            element: <NotFoundPage backTo={ROUTES.DASHBOARD} backToText="Back to Dashboard" />,
          },
        ],
      },
    ],
  },

  // Admin-only routes: require authentication + ADMIN role
  {
    element: <ProtectedRoute adminOnly />,
    children: adminRoutes,
  },

  // Root fallback for unauthenticated users & invalid paths
  {
    path: '*',
    element: <RootNotFoundRedirect />,
  },
]);

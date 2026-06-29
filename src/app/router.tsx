import { createBrowserRouter, Navigate } from 'react-router-dom';
import { adminRoutes } from '@/features/admin/router';
import VerifyEmailPage from '@/features/auth/pages/VerifyEmailPage';
import VerifyEmailSentPage from '@/features/auth/pages/VerifyEmailSentPage';
import { authRoutes } from '@/features/auth/routes';
import { BrowseCampaignPage, CampaignDetailPage, CampaignDonationPage } from '@/features/campaign';
import CampaignFormPage from '@/features/campaign/pages/CampaignFormPage';
import MyCampaignsPage from '@/features/campaign/pages/MyCampaignsPage';
import { FollowedCampaignsPage } from '@/features/campaign_follower/pages/FollowedCampaignsPage.tsx';
import MyDonationsPage from '@/features/donations/pages/MyDonationsPage';
import { ProfilePage } from '@/features/profile';
import GuestRoute from '@/shared/components/GuestRoute';
import ProtectedRoute from '@/shared/components/ProtectedRoute';
import PublicRoute from '@/shared/components/PublicRoute';
import { ROUTES } from '@/shared/constants/routes';
import { AppLayout } from '@/shared/layouts';
import AnnouncementsPage from '@/shared/layouts/AnnouncementsPage';
import DashboardPage from '@/shared/layouts/DashboardPage';
import HelpSupportPage from '@/shared/layouts/HelpSupportPage';
import NotificationsPage from '@/shared/layouts/NotificationsPage';
import SettingsPage from '@/shared/layouts/SettingsPage';

export const router = createBrowserRouter([
  // Public routes: accessible by anyone
  {
    element: <PublicRoute />,
    children: [
      { path: ROUTES.VERIFY_EMAIL, element: <VerifyEmailPage /> },
      { path: ROUTES.VERIFY_EMAIL_SENT, element: <VerifyEmailSentPage /> },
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
            path: ROUTES.CAMPAIGN_DONATE,
            element: <CampaignDonationPage />,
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
            path: ROUTES.FOLLOWED_CAMPAIGNS,
            element: <FollowedCampaignsPage />,
          },
          {
            path: ROUTES.ANNOUNCEMENTS,
            element: <AnnouncementsPage />,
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
            path: ROUTES.HELP_SUPPORT,
            element: <HelpSupportPage />,
          },
          {
            path: ROUTES.MY_DONATIONS,
            element: <MyDonationsPage />,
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
]);

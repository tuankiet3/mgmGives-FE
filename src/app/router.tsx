import { createBrowserRouter, Navigate } from 'react-router-dom';
import { adminRoutes } from '@/features/admin/router';
import { RegisterPage } from '@/features/auth';
import VerifyEmailPage from '@/features/auth/pages/VerifyEmailPage';
import VerifyEmailSentPage from '@/features/auth/pages/VerifyEmailSentPage';
import { authRoutes } from '@/features/auth/routes';
import { FollowedCampaignsPage } from '@/features/campaign_follower/pages/FollowedCampaignsPage.tsx';
import MyDonationsPage from '@/features/donations/pages/MyDonationsPage';
import { ProfilePage } from '@/features/profile';
import GuestRoute from '@/shared/components/GuestRoute';
import ProtectedRoute from '@/shared/components/ProtectedRoute';
import PublicRoute from '@/shared/components/PublicRoute';
import { ROUTES } from '@/shared/constants/routes';
import { AppLayout } from '@/shared/layouts';
import AnnouncementsPage from '@/shared/layouts/AnnouncementsPage';
import BrowseCampaignsPage from '@/shared/layouts/BrowseCampaignsPage';
import CampaignDetailPage from '@/shared/layouts/CampaignDetailPage';
import CampaignDonationPage from '@/shared/layouts/CampaignDonationPage';
import DashboardPage from '@/shared/layouts/DashboardPage';
import HelpSupportPage from '@/shared/layouts/HelpSupportPage';
import MyCampaignsPage from '@/shared/layouts/MyCampaignsPage';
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
  {
    path: '/register',
    element: <RegisterPage />,
  },

  // Protected routes — wrapped in AppLayout (Sidebar + Header)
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
            element: <BrowseCampaignsPage />,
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

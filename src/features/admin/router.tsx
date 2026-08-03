import { lazy } from 'react';
import type { RouteObject } from 'react-router';
import AdminAppLayout from '@/shared/layouts/AdminAppLayout';
import NotFoundPage from '@/shared/layouts/NotFoundPage';

const AdminCampaignDetailPage = lazy(() => import('./pages/AdminCampaignDetailPage'));
const AdminCampaignsPage = lazy(() => import('./pages/AdminCampaignsPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const AdminDonationManagement = lazy(() => import('./pages/AdminDonationManagement'));
const AdminReportsPage = lazy(() => import('./pages/AdminReportsPage'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const ProfilePage = lazy(() => import('@/features/profile/pages/ProfilePage'));

export const adminRoutes: RouteObject[] = [
  {
    path: '/admin',
    element: <AdminAppLayout />,
    children: [
      {
        index: true,
        element: <AdminDashboardPage />,
      },
      {
        path: 'users',
        element: <AdminUsersPage />,
      },
      {
        path: 'categories',
        element: <CategoriesPage />,
      },
      {
        path: 'donations',
        element: <AdminDonationManagement />,
      },
      {
        path: 'campaigns',
        element: <AdminCampaignsPage />,
      },
      {
        path: 'campaigns/:id',
        element: <AdminCampaignDetailPage />,
      },
      {
        path: 'reports',
        element: <AdminReportsPage />,
      },
      {
        path: 'profile',
        element: <ProfilePage isAdminRoute />,
      },
      {
        path: '*',
        element: <NotFoundPage backTo="/admin" backToText="Back to Admin Dashboard" />,
      },
    ],
  },
];

import { createBrowserRouter } from 'react-router-dom';
import { adminRoutes } from '@/features/admin/router';
import { RegisterPage } from '@/features/auth';
import TempDashboard from '@/features/auth/pages/TempDashboard';
import VerifyEmailPage from '@/features/auth/pages/VerifyEmailPage';
import VerifyEmailSentPage from '@/features/auth/pages/VerifyEmailSentPage';
import { authRoutes } from '@/features/auth/routes';
import { ProfilePage } from '@/features/profile';
import ProtectedRoute from '@/shared/components/ProtectedRoute';
import PublicRoute from '@/shared/components/PublicRoute';
import UserLayout from '@/shared/components/UserLayout';
import { ROUTES } from '@/shared/constants/routes';

export const router = createBrowserRouter([
  // Unguarded: accessible by anyone (logged-in or not)
  {
    path: ROUTES.VERIFY_EMAIL,
    element: <VerifyEmailPage />,
  },
  {
    path: ROUTES.VERIFY_EMAIL_SENT,
    element: <VerifyEmailSentPage />,
  },

  // Public routes (accessible only when NOT authenticated)
  {
    element: <PublicRoute />,
    children: authRoutes,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  // Protected routes (accessible only when authenticated)
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <UserLayout />,
        children: [
          {
            path: ROUTES.DEFAULT,
            element: <TempDashboard />,
          },
          {
            path: ROUTES.PROFILE,
            element: <ProfilePage />,
          },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: adminRoutes,
  },
]);

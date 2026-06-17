import { createBrowserRouter } from 'react-router-dom';
import { adminRoutes } from '@/features/admin/router';
import RegisterPage from '@/features/auth/pages/RegisterPage';
import { authRoutes } from '@/features/auth/routes';
import ProtectedRoute from '@/shared/components/ProtectedRoute';
import PublicRoute from '@/shared/components/PublicRoute';
import { ROUTES } from '@/shared/constants/routes';

export const router = createBrowserRouter([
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
        path: ROUTES.DEFAULT,
        element: (
          <div className="flex h-screen flex-col items-center justify-center bg-background text-foreground">
            <h1 className="text-2xl font-bold">MGM Gives Dashboard</h1>
            <p className="mt-2 text-muted-foreground">You are logged in</p>
          </div>
        ),
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: adminRoutes,
  },
]);

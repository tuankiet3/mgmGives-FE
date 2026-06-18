import type { RouteObject } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// These routes are wrapped in PublicRoute (redirect to / if already logged in)
export const authRoutes: RouteObject[] = [
  {
    path: ROUTES.LOGIN,
    element: <LoginPage />,
  },
  {
    path: ROUTES.REGISTER,
    element: <RegisterPage />,
  },
];

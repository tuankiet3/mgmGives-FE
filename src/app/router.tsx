import { createBrowserRouter, Navigate } from 'react-router-dom';
import RegisterPage from '@/features/auth/pages/RegisterPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/register',
    element: <RegisterPage />,
  },
  {
    path: '/login',
  },
]);

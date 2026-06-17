import { Outlet } from 'react-router-dom';

// import { Navigate, Outlet } from 'react-router-dom';
// import { ROUTES } from '@/shared/constants/routes';
// import { useAuthUser } from '@/features/auth/hooks/useAuthUser';

const ProtectedRoute = () => {
  // TODO: Replace with real API call when ready
  // const { data: user, isLoading } = useAuthUser();

  // Mock user
  const user = { id: 1, email: 'mock@example.com', name: 'Mock User' };

  if (!user) {
    // return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;

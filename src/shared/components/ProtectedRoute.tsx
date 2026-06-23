import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthUser } from '@/features/auth/hooks';
import { ROUTES } from '@/shared/constants/routes';

const ProtectedRoute = () => {
  const { data: user, isLoading } = useAuthUser();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="text-muted-foreground font-medium animate-pulse text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  // Banned users are kicked out
  if (user.status === 'BANNED') {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  // INACTIVE users can only access the default dashboard page
  if (user.status === 'INACTIVE' && location.pathname !== ROUTES.DASHBOARD) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
